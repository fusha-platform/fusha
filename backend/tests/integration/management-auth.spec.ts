import 'reflect-metadata';
import { Controller, Get } from '@nestjs/common';
import request from 'supertest';
import { CustomerApiModule } from '../../apps/customer_api/src/customer-api.module';
import type { AccountStatusService } from '../../packages/modules/identity';
import { AccountStatusService as AccountStatus } from '../../packages/modules/identity';
import type { AccessTokenVerifier } from '../../packages/shared/src/auth/access-token-verifier';
import { ACCESS_TOKEN_VERIFIER } from '../../packages/shared/src/auth/access-token-verifier';
import type { AuthTestApp } from './support';
import { createAuthTestApp, resetIdentityTables } from './support';

/** Test-only protected Customer route: shows a Management token cannot unlock the Customer surface. */
@Controller('probe-customer')
class CustomerProbe {
  @Get('protected')
  public guarded(): { ok: true } {
    return { ok: true };
  }
}

/** Management authentication end to end against PostgreSQL (contract: management/paths/auth.yaml). */
describe('Management authentication (integration)', () => {
  let t: AuthTestApp;
  const ORIGIN = 'http://localhost:8080';
  const PASSWORD = 'correct horse battery staple';
  const api = (): ReturnType<typeof request> => request(t.app.getHttpServer());
  const cookieOf = (response: request.Response): string => {
    const header = ([] as string[]).concat(response.headers['set-cookie'] ?? []);
    const value = /fusha_mgmt_rt=([^;]*)/.exec(header.join('\n'))?.[1];
    if (value === undefined) throw new Error('no refresh cookie');
    return value;
  };
  const post = (path: string, cookie?: string): request.Test => {
    const call = api()
      .post(`/api/v1/management/auth/${path}`)
      .set('Origin', ORIGIN)
      .set('X-CSRF-Protection', '1');
    return cookie === undefined ? call : call.set('Cookie', `fusha_mgmt_rt=${cookie}`);
  };

  async function signUp(email: string): Promise<void> {
    await api()
      .post('/api/v1/management/auth/sign-up')
      .send({ email, password: PASSWORD, displayName: 'Rania' })
      .expect(202);
  }

  async function signIn(email: string, password = PASSWORD): Promise<request.Response> {
    return post('sign-in').send({ email, password });
  }

  beforeAll(async () => {
    // Jest gives each test file its own module registry, so this does not leak into other suites.
    Reflect.defineMetadata('controllers', [CustomerProbe], CustomerApiModule);
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
    t.sent.length = 0;
    t.googleTokens.clear();
  });

  afterAll(async () => {
    await t.close();
  });

  describe('sign-up and email verification', () => {
    it('creates an unverified account with a hashed password and queues a verification email', async () => {
      await signUp('Rania@Example.com');
      const user = await t.prisma.user.findUniqueOrThrow({
        where: { email: 'rania@example.com' },
        include: { passwordCredential: true },
      });
      expect(user.emailVerifiedAt).toBeNull();
      expect(user.accountStatus).toBe('Active');
      expect(user.passwordCredential?.passwordHash).toMatch(/^scrypt\$/);
      expect(t.sent).toHaveLength(0); // nothing is sent inside the request

      const token = await t.deliverAndTakeToken('rania@example.com', 'verify-email');
      expect(t.sent[0]?.subject).toBe('Confirm your Fusha email address');
      expect(t.sent[0]?.text).toContain('http://localhost:8080/verify-email?token=');
      const stored = await t.prisma.emailToken.findFirstOrThrow({ where: { userId: user.id } });
      expect(stored.tokenHash).not.toBe(token);
    });

    it('answers a duplicate sign-up the same way and emails the owner a notice instead', async () => {
      await signUp('rania@example.com');
      await t.dispatcher.dispatchBatch();
      await api()
        .post('/api/v1/management/auth/sign-up')
        .set('Accept-Language', 'ar')
        .send({ email: 'RANIA@example.com', password: 'another long password' })
        .expect(202);
      await t.dispatcher.dispatchBatch();
      expect(await t.prisma.user.count()).toBe(1);
      expect(t.sent.at(-1)?.subject).toBe('لديك حساب في فُسحة بالفعل');
      // The original password still works: the duplicate changed nothing.
      expect((await signIn('rania@example.com')).status).toBe(200);
    });

    it('verifies the email once; the token cannot be reused', async () => {
      await signUp('rania@example.com');
      const token = await t.deliverAndTakeToken('rania@example.com', 'verify-email');
      await api()
        .post('/api/v1/management/auth/email-verification/confirm')
        .send({ token })
        .expect(204);
      const user = await t.prisma.user.findUniqueOrThrow({ where: { email: 'rania@example.com' } });
      expect(user.emailVerifiedAt).not.toBeNull();
      const again = await api()
        .post('/api/v1/management/auth/email-verification/confirm')
        .send({ token });
      expect(again.status).toBe(400);
      expect(again.body.code).toBe('invalid_email_token');
    });

    it('rejects expired and unknown verification tokens', async () => {
      await signUp('rania@example.com');
      const token = await t.deliverAndTakeToken('rania@example.com', 'verify-email');
      await t.prisma.emailToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      for (const candidate of [token, 'not-a-real-token']) {
        const response = await api()
          .post('/api/v1/management/auth/email-verification/confirm')
          .send({ token: candidate });
        expect(response.body.code).toBe('invalid_email_token');
      }
    });

    it('resends verification for the signed-in user and invalidates the older token', async () => {
      await signUp('rania@example.com');
      const first = await t.deliverAndTakeToken('rania@example.com', 'verify-email');
      const { accessToken } = (await signIn('rania@example.com')).body as { accessToken: string };
      await api()
        .post('/api/v1/management/auth/email-verification/resend')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(202);
      const second = await t.deliverAndTakeToken('rania@example.com', 'verify-email');
      expect(second).not.toBe(first);
      const old = await api()
        .post('/api/v1/management/auth/email-verification/confirm')
        .send({ token: first });
      expect(old.body.code).toBe('invalid_email_token');
      await api()
        .post('/api/v1/management/auth/email-verification/confirm')
        .send({ token: second })
        .expect(204);
    });
  });

  describe('sign-in, cookie and refresh rotation', () => {
    it('returns the access token in the body and the refresh token only as the cookie', async () => {
      await signUp('rania@example.com');
      const response = await signIn('rania@example.com');
      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual(['accessToken', 'expiresIn', 'tokenType']);
      expect(response.body).toMatchObject({ tokenType: 'Bearer', expiresIn: 600 });
      const setCookie = ([] as string[]).concat(response.headers['set-cookie'] ?? [])[0] ?? '';
      expect(setCookie).toMatch(
        /^fusha_mgmt_rt=[A-Za-z0-9_-]{43}; Max-Age=43200; Path=\/api\/v1\/management\/auth; Expires=.+; HttpOnly; SameSite=Strict$/,
      );
      expect(setCookie).not.toMatch(/Domain=/i);
      expect(JSON.stringify(response.body)).not.toContain(cookieOf(response));
      const stored = await t.prisma.refreshToken.findFirstOrThrow();
      expect(stored.tokenHash).not.toBe(cookieOf(response));
    });

    it('serves me with the access token and re-reads the account', async () => {
      await signUp('rania@example.com');
      const { accessToken } = (await signIn('rania@example.com')).body as { accessToken: string };
      const me = await api()
        .get('/api/v1/management/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(me.body).toEqual({
        id: expect.any(String),
        email: 'rania@example.com',
        emailVerified: false,
        displayName: 'Rania',
        accountStatus: 'Active',
        platformRoles: ['Customer'],
      });
    });

    it('does not reveal whether the account exists', async () => {
      await signUp('rania@example.com');
      const wrongPassword = await signIn('rania@example.com', 'wrong password');
      const noAccount = await signIn('nobody@example.com');
      for (const response of [wrongPassword, noAccount]) {
        expect(response.status).toBe(401);
        expect(response.body.code).toBe('invalid_credentials');
        expect(response.headers['set-cookie']).toBeUndefined();
      }
      expect(wrongPassword.body.detail).toBe(noAccount.body.detail);
    });

    it('rotates the refresh token and detects reuse by revoking the session', async () => {
      await signUp('rania@example.com');
      const first = cookieOf(await signIn('rania@example.com'));
      const rotated = await post('refresh', first);
      expect(rotated.status).toBe(200);
      const second = cookieOf(rotated);
      expect(second).not.toBe(first);

      const reuse = await post('refresh', first);
      expect(reuse.status).toBe(401);
      expect(reuse.body.code).toBe('invalid_refresh_token');
      expect(cookieOf(reuse)).toBe('');
      const session = await t.prisma.session.findFirstOrThrow();
      expect(session.revokedReason).toBe('refresh_token_reuse');
      // The legitimate holder's newer token died with the session.
      expect((await post('refresh', second)).body.code).toBe('invalid_refresh_token');
    });

    it('resolves two concurrent refreshes of one token to one rotation and a revoked session', async () => {
      await signUp('rania@example.com');
      const token = cookieOf(await signIn('rania@example.com'));
      const results = await Promise.all([post('refresh', token), post('refresh', token)]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
      const session = await t.prisma.session.findFirstOrThrow();
      expect(session.revokedAt).not.toBeNull();
    });

    it('enforces the idle and the absolute lifetime', async () => {
      await signUp('rania@example.com');
      const idle = cookieOf(await signIn('rania@example.com'));
      await t.prisma.refreshToken.updateMany({ data: { idleExpiresAt: new Date(Date.now() - 1) } });
      expect((await post('refresh', idle)).body.code).toBe('invalid_refresh_token');

      const absolute = cookieOf(await signIn('rania@example.com'));
      await t.prisma.session.updateMany({
        where: { revokedAt: null },
        data: { absoluteExpiresAt: new Date(Date.now() - 1) },
      });
      expect((await post('refresh', absolute)).body.code).toBe('invalid_refresh_token');
    });

    it('requires the CSRF header and exact Origin even with a valid cookie', async () => {
      await signUp('rania@example.com');
      const token = cookieOf(await signIn('rania@example.com'));
      const noHeader = await api()
        .post('/api/v1/management/auth/refresh')
        .set('Origin', ORIGIN)
        .set('Cookie', `fusha_mgmt_rt=${token}`);
      expect(noHeader.body.code).toBe('csrf_check_failed');
      const crossSite = await api()
        .post('/api/v1/management/auth/refresh')
        .set('Origin', 'https://evil.example')
        .set('X-CSRF-Protection', '1')
        .set('Cookie', `fusha_mgmt_rt=${token}`);
      expect(crossSite.body.code).toBe('csrf_check_failed');
      // The token was never consumed by the rejected attempts.
      expect((await post('refresh', token)).status).toBe(200);
    });
  });

  describe('surface isolation', () => {
    it('rejects a Management access token for the Customer audience', async () => {
      await signUp('rania@example.com');
      const { accessToken } = (await signIn('rania@example.com')).body as { accessToken: string };
      const verifier = t.app.get<AccessTokenVerifier>(ACCESS_TOKEN_VERIFIER, { strict: false });
      await expect(verifier.verify(accessToken, 'management')).resolves.toBeDefined();
      await expect(verifier.verify(accessToken, 'customer')).resolves.toBeUndefined();
      const response = await api()
        .get('/api/v1/customer/probe-customer/protected')
        .set('Authorization', `Bearer ${accessToken}`);
      expect(response.status).toBe(401);
      expect(response.body.code).toBe('unauthenticated');
      await api()
        .get('/api/v1/management/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    });

    it('does not refresh or sign out a Customer session through the Management API', async () => {
      await signUp('rania@example.com');
      const token = cookieOf(await signIn('rania@example.com'));
      await t.prisma.session.updateMany({ data: { surface: 'customer' } });
      expect((await post('refresh', token)).body.code).toBe('invalid_refresh_token');
      await post('sign-out', token).expect(204);
      const session = await t.prisma.session.findFirstOrThrow();
      expect(session.revokedAt).toBeNull(); // wrong surface: neither rotated nor revoked
    });
  });

  describe('sign-out and revocation', () => {
    it('revokes the session, clears the cookie and stops the access token at once', async () => {
      await signUp('rania@example.com');
      const signedIn = await signIn('rania@example.com');
      const { accessToken } = signedIn.body as { accessToken: string };
      const out = await post('sign-out', cookieOf(signedIn)).expect(204);
      expect(cookieOf(out)).toBe('');
      expect((await post('refresh', cookieOf(signedIn))).body.code).toBe('invalid_refresh_token');
      await api()
        .get('/api/v1/management/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(401);
      await post('sign-out').expect(204); // idempotent without a cookie
    });

    it('signs out every session of the account', async () => {
      await signUp('rania@example.com');
      const a = await signIn('rania@example.com');
      const b = await signIn('rania@example.com');
      await api()
        .post('/api/v1/management/auth/sign-out-all')
        .set('Authorization', `Bearer ${(a.body as { accessToken: string }).accessToken}`)
        .expect(204);
      expect(await t.prisma.session.count({ where: { revokedAt: null } })).toBe(0);
      expect((await post('refresh', cookieOf(b))).body.code).toBe('invalid_refresh_token');
    });
  });

  describe('password reset', () => {
    it('answers the same for unknown emails and sends nothing', async () => {
      await api()
        .post('/api/v1/management/auth/password-reset/request')
        .send({ email: 'nobody@example.com' })
        .expect(202);
      await t.dispatcher.dispatchBatch();
      expect(t.sent).toHaveLength(0);
    });

    it('changes the password once, revokes every session and keeps the token single-use', async () => {
      await signUp('rania@example.com');
      const before = await signIn('rania@example.com');
      await api()
        .post('/api/v1/management/auth/password-reset/request')
        .send({ email: 'rania@example.com' })
        .expect(202);
      const token = await t.deliverAndTakeToken('rania@example.com', 'reset-password');
      await api()
        .post('/api/v1/management/auth/password-reset/confirm')
        .send({ token, newPassword: 'a brand new passphrase' })
        .expect(204);

      expect((await post('refresh', cookieOf(before))).body.code).toBe('invalid_refresh_token');
      expect((await signIn('rania@example.com')).body.code).toBe('invalid_credentials');
      expect((await signIn('rania@example.com', 'a brand new passphrase')).status).toBe(200);
      const again = await api()
        .post('/api/v1/management/auth/password-reset/confirm')
        .send({ token, newPassword: 'yet another passphrase' });
      expect(again.body.code).toBe('invalid_email_token');
    });

    it('does not accept a verification token as a reset token', async () => {
      await signUp('rania@example.com');
      const token = await t.deliverAndTakeToken('rania@example.com', 'verify-email');
      const response = await api()
        .post('/api/v1/management/auth/password-reset/confirm')
        .send({ token, newPassword: 'a brand new passphrase' });
      expect(response.body.code).toBe('invalid_email_token');
    });

    it('removes the token from the outbox payload once delivered', async () => {
      await signUp('rania@example.com');
      await t.dispatcher.dispatchBatch();
      const event = await t.prisma.outboxEvent.findFirstOrThrow();
      expect(event.status).toBe('done');
      expect(event.payload).toEqual({ to: 'rania@example.com', locale: 'en' });
    });
  });

  describe('account states (D-A3)', () => {
    let accounts: AccountStatusService;
    beforeAll(() => {
      accounts = t.app.get(AccountStatus, { strict: false });
    });

    it.each([
      ['Suspended', 'account_suspended'],
      ['Disabled', 'account_disabled'],
    ] as const)(
      '%s: revokes sessions, blocks sign-in and refresh, and reveals the state only after the password',
      async (status, code) => {
        await signUp('rania@example.com');
        const signedIn = await signIn('rania@example.com');
        const user = await t.prisma.user.findUniqueOrThrow({
          where: { email: 'rania@example.com' },
        });
        await accounts.setAccountStatus(user.id, status, { type: 'system' });

        expect(await t.prisma.session.count({ where: { revokedAt: null } })).toBe(0);
        const updated = await t.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        expect(updated.authzVersion).toBe(user.authzVersion + 1);
        await api()
          .get('/api/v1/management/me')
          .set('Authorization', `Bearer ${(signedIn.body as { accessToken: string }).accessToken}`)
          .expect(401);
        expect((await post('refresh', cookieOf(signedIn))).body.code).toBe('invalid_refresh_token');

        const right = await signIn('rania@example.com');
        expect(right.status).toBe(403);
        expect(right.body.code).toBe(code);
        expect(right.headers['set-cookie']).toBeUndefined();
        expect((await signIn('rania@example.com', 'wrong password')).body.code).toBe(
          'invalid_credentials',
        );
      },
    );

    it('blocks refresh when the state changed without session revocation', async () => {
      await signUp('rania@example.com');
      const token = cookieOf(await signIn('rania@example.com'));
      await t.prisma.user.updateMany({ data: { accountStatus: 'Suspended' } });
      const response = await post('refresh', token);
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('account_suspended');
      expect(cookieOf(response)).toBe('');
    });

    it('reactivates only explicitly, and old sessions stay revoked', async () => {
      await signUp('rania@example.com');
      const token = cookieOf(await signIn('rania@example.com'));
      const user = await t.prisma.user.findUniqueOrThrow({ where: { email: 'rania@example.com' } });
      await accounts.setAccountStatus(user.id, 'Disabled', { type: 'system' });
      await accounts.setAccountStatus(user.id, 'Active', { type: 'system' });
      expect((await post('refresh', token)).body.code).toBe('invalid_refresh_token');
      expect((await signIn('rania@example.com')).status).toBe(200);
    });
  });

  describe('Google sign-in (D-A5)', () => {
    const google = (subject: string, email: string, emailVerified = true): string => {
      const token = `google-${subject}`;
      t.googleTokens.set(token, { subject, email, emailVerified });
      return token;
    };

    it('creates a verified account on first use and signs in to it afterwards', async () => {
      const idToken = google('g-1', 'Lina@Example.com');
      const first = await post('google').send({ idToken });
      expect(first.status).toBe(200);
      expect(cookieOf(first)).toHaveLength(43);
      const user = await t.prisma.user.findUniqueOrThrow({
        where: { email: 'lina@example.com' },
        include: { passwordCredential: true, externalIdentities: true },
      });
      expect(user.emailVerifiedAt).not.toBeNull();
      expect(user.passwordCredential).toBeNull();
      expect(user.externalIdentities).toHaveLength(1);
      expect((await post('google').send({ idToken })).status).toBe(200);
      expect(await t.prisma.user.count()).toBe(1);
      const session = await t.prisma.session.findFirstOrThrow();
      expect(session.amr).toEqual(['fed']);
    });

    it('never merges with an existing account of the same email', async () => {
      await signUp('rania@example.com');
      const response = await post('google').send({ idToken: google('g-2', 'RANIA@example.com') });
      expect(response.status).toBe(409);
      expect(response.body.code).toBe('account_exists_with_different_method');
      expect(await t.prisma.externalIdentity.count()).toBe(0);
      expect(await t.prisma.session.count()).toBe(0);
    });

    it('rejects unknown tokens and does not create accounts for unverified Google emails', async () => {
      expect((await post('google').send({ idToken: 'forged' })).body.code).toBe(
        'invalid_credentials',
      );
      const unverified = await post('google').send({
        idToken: google('g-3', 'new@example.com', false),
      });
      expect(unverified.body.code).toBe('invalid_credentials');
      expect(await t.prisma.user.count()).toBe(0);
    });

    it('applies account states after the Google token verifies', async () => {
      const idToken = google('g-4', 'lina@example.com');
      await post('google').send({ idToken }).expect(200);
      await t.prisma.user.updateMany({ data: { accountStatus: 'Disabled' } });
      expect((await post('google').send({ idToken })).body.code).toBe('account_disabled');
    });

    it('does not let a password reset add a password to a Google-only account', async () => {
      await post('google')
        .send({ idToken: google('g-5', 'lina@example.com') })
        .expect(200);
      await api()
        .post('/api/v1/management/auth/password-reset/request')
        .send({ email: 'lina@example.com' })
        .expect(202);
      await t.dispatcher.dispatchBatch();
      expect(t.sent).toHaveLength(0);
    });
  });
});

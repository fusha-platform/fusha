import request from 'supertest';
import type { AuthTestApp } from './support';
import {
  createAccount,
  createAuthTestApp,
  currentTotp,
  enrollTotp,
  resetIdentityTables,
  signIn as signInManagement,
  TEST_PASSWORD,
} from './support';

/** Customer authentication end to end against PostgreSQL (contract: customer/paths/auth.yaml). */
describe('Customer authentication (integration)', () => {
  let t: AuthTestApp;
  const C = '/api/v1/customer';
  const MANAGEMENT = '/api/v1/management';
  const api = (): ReturnType<typeof request> => request(t.app.getHttpServer());
  const post = (path: string, body?: object): request.Test =>
    api().post(`${C}/auth/${path}`).send(body);
  const me = (token: string): request.Test =>
    api().get(`${C}/me`).set('Authorization', `Bearer ${token}`);
  const claimsOf = (token: string): Record<string, unknown> =>
    JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString()) as Record<
      string,
      unknown
    >;
  const managementSignIn = (email: string): request.Test =>
    api()
      .post(`${MANAGEMENT}/auth/sign-in`)
      .set('Origin', 'http://localhost:8080')
      .set('X-CSRF-Protection', '1')
      .send({ email, password: TEST_PASSWORD });

  type Session = { accessToken: string; refreshToken: string; expiresIn: number };

  async function signUp(email: string): Promise<void> {
    await post('sign-up', { email, password: TEST_PASSWORD, displayName: 'Rania' }).expect(202);
  }
  const signIn = (email: string, password = TEST_PASSWORD): request.Test =>
    post('sign-in', { email, password });
  async function session(email: string): Promise<Session> {
    return (await signIn(email).expect(200)).body as Session;
  }
  const googleToken = (
    token: string,
    identity: { subject: string; email: string; emailVerified?: boolean },
  ): string => {
    t.googleTokens.set(token, { emailVerified: true, ...identity });
    return token;
  };
  const appleToken = (
    token: string,
    identity: { subject: string; email?: string; emailVerified?: boolean; nonce?: string },
  ): string => {
    t.appleTokens.set(token, { emailVerified: true, ...identity });
    return token;
  };
  const rolesOf = (email: string): Promise<number> =>
    t.prisma.platformRoleAssignment.count({ where: { user: { email } } });

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
    t.sent.length = 0;
    t.googleTokens.clear();
    t.appleTokens.clear();
  });

  afterAll(async () => {
    await t.close();
  });

  describe('guests', () => {
    it('browse public discovery without a token, while me stays protected', async () => {
      await api().get(`${C}/activities`).expect(200);
      await api().get(`${C}/activity-categories`).expect(200);
      await api().get(`${C}/stories`).expect(200);
      await api().get(`${C}/banners`).expect(200);
      await api().get(`${C}/me`).expect(401);
    });
  });

  describe('email and password', () => {
    it('signs up without revealing existence, links the email to the Customer app, and verifies', async () => {
      await signUp('Rania@Example.com');
      const user = await t.prisma.user.findUniqueOrThrow({
        where: { email: 'rania@example.com' },
        include: { passwordCredential: true },
      });
      expect(user.emailVerifiedAt).toBeNull();
      expect(user.passwordCredential?.passwordHash).toMatch(/^scrypt\$/);
      expect(await rolesOf('rania@example.com')).toBe(0);

      const token = await t.deliverAndTakeToken('rania@example.com', 'verify-email');
      expect(t.sent[0]?.text).toContain('http://localhost:8081/verify-email?token=');
      expect(t.sent[0]?.text).not.toContain('localhost:8080');
      await post('email-verification/confirm', { token }).expect(204);
      const again = await post('email-verification/confirm', { token });
      expect(again.status).toBe(400);
      expect(again.body.code).toBe('invalid_email_token');

      const { accessToken } = await session('rania@example.com');
      expect((await me(accessToken).expect(200)).body).toEqual({
        id: user.id,
        email: 'rania@example.com',
        emailVerified: true,
        displayName: 'Rania',
        accountStatus: 'Active',
      });
    });

    it('answers a duplicate sign-up the same way and sends the owner a notice', async () => {
      await signUp('rania@example.com');
      await t.dispatcher.dispatchBatch();
      await post('sign-up', { email: 'RANIA@example.com', password: 'another long password' })
        .set('Accept-Language', 'ar')
        .expect(202);
      await t.dispatcher.dispatchBatch();
      expect(await t.prisma.user.count()).toBe(1);
      expect(t.sent.at(-1)?.subject).toBe('لديك حساب في فُسحة بالفعل');
      expect(t.sent.at(-1)?.text).toContain('http://localhost:8081/forgot-password');
    });

    it('issues body tokens only: no cookie, a customer-audience token, no roles', async () => {
      await signUp('rania@example.com');
      const response = await signIn('rania@example.com').expect(200);
      expect(response.headers['set-cookie']).toBeUndefined();
      expect(Object.keys(response.body).sort()).toEqual(
        ['accessToken', 'expiresIn', 'refreshToken', 'tokenType'].sort(),
      );
      const claims = claimsOf(response.body.accessToken);
      expect(claims).toMatchObject({ aud: 'customer', amr: ['pwd'] });
      expect(JSON.stringify(claims)).not.toMatch(/role|permission/i);
      expect((await me(response.body.accessToken).expect(200)).body).not.toHaveProperty(
        'platformRoles',
      );
    });

    it('rejects a wrong password, an unknown email and a federated-only account the same way', async () => {
      await signUp('rania@example.com');
      await post('google', {
        idToken: googleToken('g1', { subject: 'g-1', email: 'sami@example.com' }),
      }).expect(200);
      for (const attempt of [
        signIn('rania@example.com', 'wrong password'),
        signIn('nobody@example.com'),
        signIn('sami@example.com'),
      ]) {
        const response = await attempt;
        expect(response.status).toBe(401);
        expect(response.body.code).toBe('invalid_credentials');
      }
    });

    it('rejects malformed bodies and unknown fields such as a role', async () => {
      for (const [body, code] of [
        [{ email: 'not-an-email', password: TEST_PASSWORD }, 'validation_failed'],
        [{ email: 'a@example.com', password: 'short' }, 'validation_failed'],
        [{ email: 'a@example.com', password: TEST_PASSWORD, role: 'SuperAdmin' }, 'unknown_field'],
      ] as const) {
        const response = await post('sign-up', body);
        expect(response.status).toBe(400);
        expect(response.body.code).toBe(code);
      }
      expect(await t.prisma.user.count()).toBe(0);
    });

    it('refuses Suspended and Disabled accounts only after the password verifies (D-A3)', async () => {
      await signUp('rania@example.com');
      const { refreshToken } = await session('rania@example.com');
      await t.prisma.user.update({
        where: { email: 'rania@example.com' },
        data: { accountStatus: 'Suspended' },
      });
      const wrongPassword = await signIn('rania@example.com', 'wrong password');
      expect(wrongPassword.body.code).toBe('invalid_credentials');
      const suspended = await signIn('rania@example.com');
      expect(suspended.status).toBe(403);
      expect(suspended.body.code).toBe('account_suspended');
      const refresh = await post('refresh', { refreshToken });
      expect(refresh.status).toBe(403);
      expect(refresh.body.code).toBe('account_suspended');
      await t.prisma.user.update({
        where: { email: 'rania@example.com' },
        data: { accountStatus: 'Disabled' },
      });
      expect((await signIn('rania@example.com')).body.code).toBe('account_disabled');
    });
  });

  describe('session lifecycle', () => {
    it('rotates the refresh token, restores the session, and revokes it when a token is reused', async () => {
      await signUp('rania@example.com');
      const first = await session('rania@example.com');
      const second = (await post('refresh', { refreshToken: first.refreshToken }).expect(200))
        .body as Session;
      expect(second.refreshToken).not.toBe(first.refreshToken);
      await me(second.accessToken).expect(200);

      const reuse = await post('refresh', { refreshToken: first.refreshToken });
      expect(reuse.status).toBe(401);
      expect(reuse.body.code).toBe('invalid_refresh_token');
      expect((await post('refresh', { refreshToken: second.refreshToken })).status).toBe(401);
      await me(second.accessToken).expect(401);
    });

    it('resolves two concurrent uses of one refresh token to one rotation', async () => {
      await signUp('rania@example.com');
      const { refreshToken } = await session('rania@example.com');
      const results = await Promise.all([
        post('refresh', { refreshToken }),
        post('refresh', { refreshToken }),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
    });

    it('rejects an unknown refresh token and a Management refresh token', async () => {
      await createAccount(t, 'staff@example.com');
      const management = await managementSignIn('staff@example.com').expect(200);
      const cookieToken = /fusha_mgmt_rt=([^;]*)/.exec(
        ([] as string[]).concat(management.headers['set-cookie'] ?? []).join(';'),
      )![1]!;
      for (const refreshToken of ['unknown-token', cookieToken]) {
        const response = await post('refresh', { refreshToken });
        expect(response.status).toBe(401);
        expect(response.body.code).toBe('invalid_refresh_token');
      }
      await api()
        .post(`${MANAGEMENT}/auth/refresh`)
        .set('Origin', 'http://localhost:8080')
        .set('X-CSRF-Protection', '1')
        .set('Cookie', `fusha_mgmt_rt=${cookieToken}`)
        .expect(200);
    });

    it('signs out one session without an access token, idempotently, and keeps the others', async () => {
      await signUp('rania@example.com');
      const phone = await session('rania@example.com');
      const tablet = await session('rania@example.com');
      await post('sign-out', { refreshToken: phone.refreshToken }).expect(204);
      await post('sign-out', { refreshToken: phone.refreshToken }).expect(204);
      await post('sign-out', { refreshToken: 'unknown-token' }).expect(204);
      await me(phone.accessToken).expect(401);
      expect((await post('refresh', { refreshToken: phone.refreshToken })).status).toBe(401);
      await me(tablet.accessToken).expect(200);
    });

    it('signs out everywhere with a Bearer token', async () => {
      await signUp('rania@example.com');
      const phone = await session('rania@example.com');
      const tablet = await session('rania@example.com');
      await api().post(`${C}/auth/sign-out-all`).expect(401);
      await api()
        .post(`${C}/auth/sign-out-all`)
        .set('Authorization', `Bearer ${phone.accessToken}`)
        .expect(204);
      await me(tablet.accessToken).expect(401);
      expect((await post('refresh', { refreshToken: tablet.refreshToken })).status).toBe(401);
    });

    it('keeps Customer and Management tokens apart in both directions', async () => {
      await createAccount(t, 'rania@example.com');
      const customer = await session('rania@example.com');
      const management = await signInManagement(t, 'rania@example.com');
      await me(management).expect(401);
      await api()
        .get(`${MANAGEMENT}/me`)
        .set('Authorization', `Bearer ${customer.accessToken}`)
        .expect(401);
      await me(customer.accessToken).expect(200);
    });

    it('resends verification to the Customer app for an authenticated, unverified customer', async () => {
      await signUp('rania@example.com');
      await t.dispatcher.dispatchBatch();
      t.sent.length = 0;
      await api().post(`${C}/auth/email-verification/resend`).expect(401);
      const { accessToken } = await session('rania@example.com');
      await api()
        .post(`${C}/auth/email-verification/resend`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(202);
      await t.deliverAndTakeToken('rania@example.com', 'verify-email');
      expect(t.sent[0]?.text).toContain('http://localhost:8081/verify-email?token=');
    });
  });

  describe('password reset', () => {
    it('emails a Customer link, sets the password, revokes every session and burns the token', async () => {
      await signUp('rania@example.com');
      const old = await session('rania@example.com');
      await post('password-reset/request', { email: 'Rania@example.com' }).expect(202);
      const token = await t.deliverAndTakeToken('rania@example.com', 'reset-password');
      expect(t.sent.at(-1)?.text).toContain('http://localhost:8081/reset-password?token=');
      await post('password-reset/confirm', { token, newPassword: 'a brand new password' }).expect(
        204,
      );
      await me(old.accessToken).expect(401);
      expect((await post('refresh', { refreshToken: old.refreshToken })).status).toBe(401);
      expect((await signIn('rania@example.com')).status).toBe(401);
      expect((await signIn('rania@example.com', 'a brand new password')).status).toBe(200);
      const reused = await post('password-reset/confirm', {
        token,
        newPassword: 'yet another password',
      });
      expect(reused.body.code).toBe('invalid_email_token');
    });

    it('answers 202 for unknown and federated-only accounts and sends nothing', async () => {
      await post('google', {
        idToken: googleToken('g1', { subject: 'g-1', email: 'sami@example.com' }),
      }).expect(200);
      await post('password-reset/request', { email: 'nobody@example.com' }).expect(202);
      await post('password-reset/request', { email: 'sami@example.com' }).expect(202);
      await t.dispatcher.dispatchBatch();
      expect(t.sent).toHaveLength(0);
    });
  });

  describe('Google', () => {
    it('creates a Customer-only account with a verified email, then signs in to the same one', async () => {
      const idToken = googleToken('g1', { subject: 'g-1', email: 'Sami@Example.com' });
      const created = await post('google', { idToken }).expect(200);
      expect(created.headers['set-cookie']).toBeUndefined();
      expect(claimsOf(created.body.accessToken)).toMatchObject({ aud: 'customer', amr: ['fed'] });
      const user = await t.prisma.user.findUniqueOrThrow({
        where: { email: 'sami@example.com' },
        include: { externalIdentities: true, memberships: true },
      });
      expect(user.emailVerifiedAt).not.toBeNull();
      expect(user.externalIdentities).toHaveLength(1);
      expect(user.memberships).toHaveLength(0);
      expect(await rolesOf('sami@example.com')).toBe(0);
      expect((await me(created.body.accessToken).expect(200)).body.emailVerified).toBe(true);

      await post('google', { idToken }).expect(200);
      expect(await t.prisma.user.count()).toBe(1);
      expect(await rolesOf('sami@example.com')).toBe(0);
    });

    it('signs in a linked identity even if the provider now reports another email', async () => {
      await post('google', {
        idToken: googleToken('g1', { subject: 'g-1', email: 'sami@example.com' }),
      }).expect(200);
      const moved = googleToken('g2', { subject: 'g-1', email: 'changed@example.com' });
      const response = await post('google', { idToken: moved }).expect(200);
      expect((await me(response.body.accessToken).expect(200)).body.email).toBe('sami@example.com');
      expect(await t.prisma.user.count()).toBe(1);
    });

    it('never links to an existing account with the same email', async () => {
      await createAccount(t, 'rania@example.com');
      const response = await post('google', {
        idToken: googleToken('g1', { subject: 'g-9', email: 'rania@example.com' }),
      });
      expect(response.status).toBe(409);
      expect(response.body.code).toBe('account_exists_with_different_method');
      expect(await t.prisma.externalIdentity.count()).toBe(0);
    });

    it('rejects an unverified email, an unknown token and an invalid body', async () => {
      const unverified = googleToken('g1', {
        subject: 'g-1',
        email: 'sami@example.com',
        emailVerified: false,
      });
      expect((await post('google', { idToken: unverified })).body.code).toBe('invalid_credentials');
      expect((await post('google', { idToken: 'forged' })).status).toBe(401);
      expect((await post('google', {})).status).toBe(400);
      expect(await t.prisma.user.count()).toBe(0);
    });

    it('refuses a Suspended federated account', async () => {
      const idToken = googleToken('g1', { subject: 'g-1', email: 'sami@example.com' });
      await post('google', { idToken }).expect(200);
      await t.prisma.user.update({
        where: { email: 'sami@example.com' },
        data: { accountStatus: 'Suspended' },
      });
      const response = await post('google', { idToken });
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('account_suspended');
    });
  });

  describe('Apple', () => {
    it('creates a Customer-only account, uses the client display name once, and verifies the nonce', async () => {
      const idToken = appleToken('a1', {
        subject: 'apple-1',
        email: 'abc123@privaterelay.appleid.com',
        nonce: 'nonce-1234567890',
      });
      const wrongNonce = await post('apple', { idToken, nonce: 'another-nonce-123' });
      expect(wrongNonce.status).toBe(401);
      expect(wrongNonce.body.code).toBe('invalid_credentials');
      expect(await t.prisma.user.count()).toBe(0);

      const created = await post('apple', {
        idToken,
        nonce: 'nonce-1234567890',
        displayName: 'Rania',
      }).expect(200);
      expect(created.headers['set-cookie']).toBeUndefined();
      expect(claimsOf(created.body.accessToken)).toMatchObject({ aud: 'customer', amr: ['fed'] });
      const user = await t.prisma.user.findUniqueOrThrow({
        where: { email: 'abc123@privaterelay.appleid.com' },
        include: { externalIdentities: true },
      });
      expect(user.displayName).toBe('Rania');
      expect(user.emailVerifiedAt).not.toBeNull();
      expect(user.externalIdentities.map((i) => i.provider)).toEqual(['apple']);
      expect(await rolesOf('abc123@privaterelay.appleid.com')).toBe(0);
    });

    it('signs in a linked subject without any email in the token, ignoring a new display name', async () => {
      await post('apple', {
        idToken: appleToken('a1', { subject: 'apple-1', email: 'sami@example.com' }),
        displayName: 'Sami',
      }).expect(200);
      const later = appleToken('a2', { subject: 'apple-1', emailVerified: false });
      const response = await post('apple', { idToken: later, displayName: 'Someone Else' }).expect(
        200,
      );
      const profile = (await me(response.body.accessToken).expect(200)).body;
      expect(profile).toMatchObject({ email: 'sami@example.com', displayName: 'Sami' });
    });

    it('cannot create an account without a verified email', async () => {
      const noEmail = appleToken('a1', { subject: 'apple-1' });
      const unverified = appleToken('a2', {
        subject: 'apple-2',
        email: 'x@example.com',
        emailVerified: false,
      });
      for (const idToken of [noEmail, unverified, 'forged']) {
        const response = await post('apple', { idToken });
        expect(response.status).toBe(401);
        expect(response.body.code).toBe('invalid_credentials');
      }
      expect(await t.prisma.user.count()).toBe(0);
    });

    it('never links to an account that already has the email, whatever its method', async () => {
      await createAccount(t, 'rania@example.com');
      await post('google', {
        idToken: googleToken('g1', { subject: 'g-1', email: 'sami@example.com' }),
      }).expect(200);
      for (const email of ['rania@example.com', 'sami@example.com']) {
        const response = await post('apple', {
          idToken: appleToken(`a-${email}`, { subject: `apple-${email}`, email }),
        });
        expect(response.status).toBe(409);
        expect(response.body.code).toBe('account_exists_with_different_method');
      }
      expect(await t.prisma.externalIdentity.count({ where: { provider: 'apple' } })).toBe(0);
      expect(await t.prisma.user.count()).toBe(2);
    });

    it('treats the same subject from Google and Apple as different identities', async () => {
      await post('google', {
        idToken: googleToken('g1', { subject: 'same-sub', email: 'sami@example.com' }),
      }).expect(200);
      const response = await post('apple', {
        idToken: appleToken('a1', { subject: 'same-sub', email: 'other@example.com' }),
      }).expect(200);
      expect((await me(response.body.accessToken).expect(200)).body.email).toBe(
        'other@example.com',
      );
    });

    it('refuses a Disabled federated account', async () => {
      const idToken = appleToken('a1', { subject: 'apple-1', email: 'sami@example.com' });
      await post('apple', { idToken }).expect(200);
      await t.prisma.user.update({
        where: { email: 'sami@example.com' },
        data: { accountStatus: 'Disabled' },
      });
      expect((await post('apple', { idToken })).body.code).toBe('account_disabled');
    });
  });

  describe('multi-factor', () => {
    it('answers 202 for an enrolled account, issues no session, and completes with a code', async () => {
      await createAccount(t, 'rania@example.com');
      await enrollTotp(t, 'rania@example.com', await signInManagement(t, 'rania@example.com'));
      await t.prisma.mfaTotpFactor.updateMany({ data: { lastUsedStep: null } });

      const first = await signIn('rania@example.com');
      expect(first.status).toBe(202);
      expect(Object.keys(first.body).sort()).toEqual(['challengeToken', 'expiresIn']);
      const wrong = await post('mfa/verify', {
        challengeToken: first.body.challengeToken,
        code: '000000',
      });
      expect(wrong.status).toBe(400);
      expect(wrong.body.code).toBe('invalid_mfa_code');
      const verified = await post('mfa/verify', {
        challengeToken: first.body.challengeToken,
        code: currentTotp('rania@example.com'),
      }).expect(200);
      expect(verified.headers['set-cookie']).toBeUndefined();
      const claims = claimsOf(verified.body.accessToken);
      expect(claims).toMatchObject({ aud: 'customer' });
      expect(claims.amr).toEqual(expect.arrayContaining(['pwd', 'mfa']));
      await me(verified.body.accessToken).expect(200);
    });

    it('does not accept a Management challenge on the Customer surface', async () => {
      await createAccount(t, 'rania@example.com');
      await enrollTotp(t, 'rania@example.com', await signInManagement(t, 'rania@example.com'));
      await t.prisma.mfaTotpFactor.updateMany({ data: { lastUsedStep: null } });
      const first = await managementSignIn('rania@example.com').expect(202);
      const response = await post('mfa/verify', {
        challengeToken: first.body.challengeToken,
        code: currentTotp('rania@example.com'),
      });
      expect(response.status).toBe(401);
      expect(response.body.code).toBe('invalid_mfa_challenge');
    });
  });

  describe('responses never expose secrets', () => {
    it('keeps passwords, hashes and provider tokens out of every response', async () => {
      await signUp('rania@example.com');
      const idToken = googleToken('google-secret-token', {
        subject: 'g-1',
        email: 's@example.com',
      });
      const bodies = [
        (await signIn('rania@example.com')).text,
        (await post('google', { idToken })).text,
        (await post('google', { idToken: 'forged-token-value' })).text,
        (await signIn('rania@example.com', 'wrong password')).text,
      ];
      for (const text of bodies) {
        expect(text).not.toContain(TEST_PASSWORD);
        expect(text).not.toContain('scrypt$');
        expect(text).not.toContain('google-secret-token');
        expect(text).not.toContain('forged-token-value');
      }
    });
  });
});

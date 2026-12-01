import request from 'supertest';
import { AuditService } from '../../packages/modules/audit';
import { PlatformAdministrationService } from '../../packages/modules/identity';
import {
  base32Decode,
  hashRecoveryCode,
  timeStep,
  totpCode,
} from '../../packages/modules/identity/domain/totp';
import type { AuthTestApp } from './support';
import {
  createAccount,
  createAuthTestApp,
  currentTotp,
  enrollTotp,
  resetIdentityTables,
  signIn,
  signInWithMfa,
  TEST_PASSWORD,
} from './support';

/** TOTP multi-factor authentication against PostgreSQL (ADR-0008; contract management/paths/mfa.yaml). */
describe('MFA (integration)', () => {
  let t: AuthTestApp;
  const M = '/api/v1/management';
  const ORIGIN = 'http://localhost:8080';
  const api = (): ReturnType<typeof request> => request(t.app.getHttpServer());
  const as = (token: string) => ({
    get: (path: string) => api().get(`${M}${path}`).set('Authorization', `Bearer ${token}`),
    post: (path: string, body?: object) =>
      api().post(`${M}${path}`).set('Authorization', `Bearer ${token}`).send(body),
  });
  const cookieCall = (path: string) =>
    api().post(`${M}/auth/${path}`).set('Origin', ORIGIN).set('X-CSRF-Protection', '1');
  const firstFactor = (email: string) =>
    cookieCall('sign-in').send({ email, password: TEST_PASSWORD });
  const verify = (challengeToken: string, factor: object) =>
    cookieCall('mfa/verify').send({ challengeToken, ...factor });
  const claims = (accessToken: string): { amr: string[] } =>
    JSON.parse(Buffer.from(accessToken.split('.')[1]!, 'base64url').toString()) as {
      amr: string[];
    };
  const refreshCookie = (response: request.Response): string =>
    /fusha_mgmt_rt=([^;]*)/.exec(
      ([] as string[]).concat(response.headers['set-cookie'] ?? []).join(';'),
    )?.[1] ?? '';

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
  });

  afterAll(async () => {
    await t.close();
  });

  describe('enrollment', () => {
    it('needs an authenticated session', async () => {
      await api().post(`${M}/me/mfa/totp/enrollment`).expect(401);
      await api().post(`${M}/me/mfa/totp/enrollment/confirm`).send({ code: '123456' }).expect(401);
    });

    it('shows the secret once, stores it encrypted, and activates only with a valid code', async () => {
      const userId = await createAccount(t, 'rania@example.com');
      const token = await signIn(t, 'rania@example.com');
      const started = await as(token).post('/me/mfa/totp/enrollment').expect(201);
      expect(started.headers['cache-control']).toBe('no-store');
      expect(started.body).toMatchObject({ issuer: 'Fusha', accountName: 'rania@example.com' });
      expect(started.body.otpauthUri).toContain(`secret=${started.body.secret}`);
      const stored = await t.prisma.mfaTotpFactor.findUniqueOrThrow({ where: { userId } });
      expect(stored.status).toBe('Pending');
      expect(stored.secretCiphertext).toMatch(/^v1:/);
      expect(stored.secretCiphertext).not.toContain(started.body.secret);

      const wrong = await as(token).post('/me/mfa/totp/enrollment/confirm', { code: '000000' });
      expect(wrong.status).toBe(400);
      expect(wrong.body.code).toBe('invalid_mfa_code');
      expect((await as(token).get('/me/mfa').expect(200)).body).toEqual({
        totpEnrolled: false,
        recoveryCodesRemaining: 0,
      });

      const restarted = await as(token).post('/me/mfa/totp/enrollment').expect(201);
      expect(restarted.body.secret).not.toBe(started.body.secret);
      await t.prisma.mfaTotpFactor.delete({ where: { userId } }); // start over through the helper
      const codes = await enrollTotp(t, 'rania@example.com', token);
      expect(codes).toHaveLength(10);
      const hashes = await t.prisma.mfaRecoveryCode.findMany({ where: { userId } });
      expect(hashes).toHaveLength(10);
      expect(hashes.map((h) => h.codeHash)).not.toContain(codes[0]);

      const again = await as(token).post('/me/mfa/totp/enrollment');
      expect(again.status).toBe(401); // authz_ver bumped by enrollment: refresh first
      const audit = await t.prisma.auditRecord.findMany({ where: { targetId: userId } });
      expect(audit.map((r) => r.action)).toEqual(['mfa.enrolled']);
    });

    it('upgrades the enrolling session to MFA after a refresh, and keeps it through rotation', async () => {
      await createAccount(t, 'rania@example.com');
      const signedIn = await firstFactor('rania@example.com').expect(200);
      await enrollTotp(t, 'rania@example.com', signedIn.body.accessToken);
      const refreshed = await cookieCall('refresh')
        .set('Cookie', `fusha_mgmt_rt=${refreshCookie(signedIn)}`)
        .expect(200);
      expect(claims(refreshed.body.accessToken).amr).toEqual(['pwd', 'otp', 'mfa']);
      const status = await as(refreshed.body.accessToken).get('/me/mfa').expect(200);
      expect(status.body).toMatchObject({ totpEnrolled: true, recoveryCodesRemaining: 10 });
      expect(JSON.stringify(status.body)).not.toMatch(/secret/i);
      const again = await as(refreshed.body.accessToken).post('/me/mfa/totp/enrollment');
      expect(again.body.code).toBe('mfa_already_enrolled');
    });

    it('activates once under concurrent confirmations; only the returned recovery codes work', async () => {
      const userId = await createAccount(t, 'rania@example.com');
      const token = await signIn(t, 'rania@example.com');
      const started = await as(token).post('/me/mfa/totp/enrollment').expect(201);
      const code = totpCode(base32Decode(started.body.secret), timeStep(Date.now() / 1000));
      const results = await Promise.all(
        [1, 2].map(() => as(token).post('/me/mfa/totp/enrollment/confirm', { code })),
      );
      // The loser gets 409, or 401 when the winner's authz_ver bump lands before its auth check.
      expect(results.map((response) => response.status).filter((s) => s === 200)).toHaveLength(1);
      const winner = results.find((response) => response.status === 200)!;
      const loser = results.find((response) => response.status !== 200)!;
      expect(['mfa_already_enrolled', 'unauthenticated']).toContain(loser.body.code);
      const stored = await t.prisma.mfaRecoveryCode.findMany({ where: { userId } });
      expect(stored.map((row) => row.codeHash).sort()).toEqual(
        (winner.body.recoveryCodes as string[]).map(hashRecoveryCode).sort(),
      );
    });

    it('a restart racing an in-flight confirmation waits, then is refused; the confirmed factor survives', async () => {
      const userId = await createAccount(t, 'rania@example.com');
      const token = await signIn(t, 'rania@example.com');
      const started = await as(token).post('/me/mfa/totp/enrollment').expect(201);
      const verified = await t.prisma.mfaTotpFactor.findUniqueOrThrow({ where: { userId } });
      const code = totpCode(base32Decode(started.body.secret), timeStep(Date.now() / 1000));

      // Hold the confirmation inside its transaction: factor activated and row locked, not committed.
      let entered!: () => void;
      let release!: () => void;
      const inside = new Promise<void>((resolve) => (entered = resolve));
      const gate = new Promise<void>((resolve) => (release = resolve));
      const audit = t.app.get(AuditService);
      const record = audit.record.bind(audit);
      const spy = jest
        .spyOn(audit, 'record')
        .mockImplementationOnce(async (...args: Parameters<AuditService['record']>) => {
          entered();
          await gate;
          return record(...args);
        });
      try {
        const confirming = as(token)
          .post('/me/mfa/totp/enrollment/confirm', { code })
          .then((response) => response);
        await inside;
        const restarting = as(token)
          .post('/me/mfa/totp/enrollment')
          .then((response) => response);
        // Deterministic interleaving: release only once PostgreSQL reports the restart blocked.
        for (;;) {
          const [row] = await t.prisma.$queryRaw<{ waiting: number }[]>`
            SELECT count(*)::int AS waiting FROM pg_stat_activity
            WHERE datname = current_database() AND wait_event_type = 'Lock'`;
          if (row!.waiting > 0) break;
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        release();
        const [confirmed, restarted] = await Promise.all([confirming, restarting]);

        expect(confirmed.status).toBe(200);
        expect(restarted.status).toBe(409);
        expect(restarted.body.code).toBe('mfa_already_enrolled');
        const factor = await t.prisma.mfaTotpFactor.findUniqueOrThrow({ where: { userId } });
        expect(factor.status).toBe('Active');
        expect(factor.secretCiphertext).toBe(verified.secretCiphertext);
        const stored = await t.prisma.mfaRecoveryCode.findMany({ where: { userId } });
        expect(stored.map((row) => row.codeHash).sort()).toEqual(
          (confirmed.body.recoveryCodes as string[]).map(hashRecoveryCode).sort(),
        );
        expect(
          await t.prisma.auditRecord.count({ where: { targetId: userId, action: 'mfa.enrolled' } }),
        ).toBe(1);
      } finally {
        release();
        spy.mockRestore();
      }
    });

    it('a confirmation for a replaced enrollment never activates the restarted one', async () => {
      const userId = await createAccount(t, 'rania@example.com');
      const token = await signIn(t, 'rania@example.com');
      const older = await as(token).post('/me/mfa/totp/enrollment').expect(201);
      const olderCode = totpCode(base32Decode(older.body.secret), timeStep(Date.now() / 1000));
      const newer = await as(token).post('/me/mfa/totp/enrollment').expect(201);
      const restarted = await t.prisma.mfaTotpFactor.findUniqueOrThrow({ where: { userId } });

      const stale = await as(token).post('/me/mfa/totp/enrollment/confirm', { code: olderCode });
      expect(stale.status).toBe(400);
      expect(stale.body.code).toBe('invalid_mfa_code');
      expect(await t.prisma.mfaTotpFactor.findUniqueOrThrow({ where: { userId } })).toEqual(
        restarted,
      );
      expect(await t.prisma.mfaRecoveryCode.count({ where: { userId } })).toBe(0);
      expect(
        await t.prisma.auditRecord.count({ where: { targetId: userId, action: 'mfa.enrolled' } }),
      ).toBe(0);

      const newerCode = totpCode(base32Decode(newer.body.secret), timeStep(Date.now() / 1000));
      await as(token).post('/me/mfa/totp/enrollment/confirm', { code: newerCode }).expect(200);
    });

    it('limits enrollment restarts per account', async () => {
      await createAccount(t, 'rania@example.com');
      const token = await signIn(t, 'rania@example.com');
      for (let i = 0; i < 5; i++) await as(token).post('/me/mfa/totp/enrollment').expect(201);
      const limited = await as(token).post('/me/mfa/totp/enrollment');
      expect(limited.status).toBe(429);
      expect(limited.body).toMatchObject({ code: 'rate_limited', retryable: true });
    });
  });

  describe('sign-in challenge', () => {
    beforeEach(async () => {
      await createAccount(t, 'rania@example.com');
      await enrollTotp(t, 'rania@example.com', await signIn(t, 'rania@example.com'));
    });

    it('issues no session before the second factor, then a full MFA session', async () => {
      const first = await firstFactor('rania@example.com').expect(202);
      expect(Object.keys(first.body).sort()).toEqual(['challengeToken', 'expiresIn']);
      expect(first.body.expiresIn).toBe(300);
      expect(first.headers['set-cookie']).toBeUndefined();
      const sessionsBefore = await t.prisma.session.count({ where: { revokedAt: null } });

      const verified = await verify(first.body.challengeToken, {
        code: currentTotp('rania@example.com', 1),
      }).expect(200);
      expect(claims(verified.body.accessToken).amr).toEqual(['pwd', 'otp', 'mfa']);
      expect(refreshCookie(verified)).toHaveLength(43);
      expect(await t.prisma.session.count({ where: { revokedAt: null } })).toBe(sessionsBefore + 1);

      const reused = await verify(first.body.challengeToken, {
        code: currentTotp('rania@example.com', 1),
      });
      expect(reused.status).toBe(401);
      expect(reused.body.code).toBe('invalid_mfa_challenge');
    });

    it('rejects a replayed TOTP code on a new challenge', async () => {
      const code = currentTotp('rania@example.com', 1);
      const first = await firstFactor('rania@example.com').expect(202);
      await verify(first.body.challengeToken, { code }).expect(200);
      const second = await firstFactor('rania@example.com').expect(202);
      const replay = await verify(second.body.challengeToken, { code });
      expect(replay.status).toBe(400);
      expect(replay.body.code).toBe('invalid_mfa_code');
    });

    it('accepts each recovery code once and audits its use', async () => {
      const userId = (
        await t.prisma.user.findUniqueOrThrow({ where: { email: 'rania@example.com' } })
      ).id;
      const token = await signInWithMfa(t, 'rania@example.com');
      const codes = (
        await as(token)
          .post('/me/mfa/recovery-codes', { code: currentTotp('rania@example.com', 1) })
          .expect(200)
      ).body.recoveryCodes as string[];
      const first = await firstFactor('rania@example.com').expect(202);
      const recovered = await verify(first.body.challengeToken, {
        recoveryCode: codes[0]!.toUpperCase(),
      }).expect(200);
      expect(claims(recovered.body.accessToken).amr).toEqual(['pwd', 'rec', 'mfa']);
      const second = await firstFactor('rania@example.com').expect(202);
      const reused = await verify(second.body.challengeToken, { recoveryCode: codes[0] });
      expect(reused.body.code).toBe('invalid_mfa_code');
      const status = await as(recovered.body.accessToken).get('/me/mfa').expect(200);
      expect(status.body.recoveryCodesRemaining).toBe(9);
      const actions = (await t.prisma.auditRecord.findMany({ where: { targetId: userId } })).map(
        (r) => r.action,
      );
      expect(actions).toEqual(
        expect.arrayContaining(['mfa.recovery_codes_regenerated', 'mfa.recovery_code_used']),
      );
    });

    it('needs exactly one second factor', async () => {
      const first = await firstFactor('rania@example.com').expect(202);
      for (const body of [{}, { code: '123456', recoveryCode: 'abcde-fghij' }]) {
        const response = await verify(first.body.challengeToken, body);
        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
      }
    });

    it('ends a challenge after five wrong codes', async () => {
      const first = await firstFactor('rania@example.com').expect(202);
      for (let i = 0; i < 5; i++) {
        expect((await verify(first.body.challengeToken, { code: '000000' })).body.code).toBe(
          'invalid_mfa_code',
        );
      }
      const correct = await verify(first.body.challengeToken, {
        code: currentTotp('rania@example.com'),
      });
      expect(correct.status).toBe(401);
      expect(correct.body.code).toBe('invalid_mfa_challenge');
    });

    it('rate limits code guessing per account across challenges', async () => {
      // 10 code checks per 15 minutes; enrollment's confirmation already used one.
      const statuses: number[] = [];
      for (let round = 0; round < 2; round++) {
        const challenge = await firstFactor('rania@example.com').expect(202);
        for (let i = 0; i < 5; i++) {
          statuses.push((await verify(challenge.body.challengeToken, { code: '000000' })).status);
        }
      }
      expect(statuses).toEqual([...Array<number>(9).fill(400), 429]);
      const third = await firstFactor('rania@example.com').expect(202);
      const limited = await verify(third.body.challengeToken, {
        code: currentTotp('rania@example.com', 1),
      });
      expect(limited.status).toBe(429);
      expect(limited.body).toMatchObject({ code: 'rate_limited', retryable: true });
    });

    it('expires challenges and re-checks the account state', async () => {
      const first = await firstFactor('rania@example.com').expect(202);
      await t.prisma.mfaChallenge.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      expect(
        (await verify(first.body.challengeToken, { code: currentTotp('rania@example.com') })).body
          .code,
      ).toBe('invalid_mfa_challenge');
      const second = await firstFactor('rania@example.com').expect(202);
      await t.prisma.user.updateMany({
        where: { email: 'rania@example.com' },
        data: { accountStatus: 'Suspended' },
      });
      const suspended = await verify(second.body.challengeToken, {
        code: currentTotp('rania@example.com', 1),
      });
      expect(suspended.status).toBe(403);
      expect(suspended.body.code).toBe('account_suspended');
    });
  });

  describe('Customers', () => {
    it('are never forced into MFA', async () => {
      await createAccount(t, 'customer@example.com');
      const signedIn = await firstFactor('customer@example.com').expect(200);
      await as(signedIn.body.accessToken).get('/me').expect(200);
      await as(signedIn.body.accessToken)
        .post('/provider-applications', { organizationType: 'Organizer', name: 'Trail Club' })
        .expect(201);
      expect((await as(signedIn.body.accessToken).get('/me/mfa')).body.totpEnrolled).toBe(false);
    });
  });

  describe('privileged access', () => {
    let rootId: string;
    beforeEach(async () => {
      rootId = await createAccount(t, 'root1@example.com');
      await createAccount(t, 'root2@example.com');
      await t.app
        .get(PlatformAdministrationService)
        .bootstrapSuperAdmins(['root1@example.com', 'root2@example.com']);
    });

    it('requires enrollment, then a session that completed MFA', async () => {
      const before = await firstFactor('root1@example.com').expect(200);
      const other = await firstFactor('root1@example.com').expect(200); // a second, password-only session
      const denied = await as(before.body.accessToken).get('/admin/provider-applications');
      expect(denied.status).toBe(403);
      expect(denied.body.code).toBe('mfa_enrollment_required');

      await enrollTotp(t, 'root1@example.com', before.body.accessToken);
      const upgraded = await cookieCall('refresh')
        .set('Cookie', `fusha_mgmt_rt=${refreshCookie(before)}`)
        .expect(200);
      await as(upgraded.body.accessToken).get('/admin/provider-applications').expect(200);

      const passwordOnly = await cookieCall('refresh')
        .set('Cookie', `fusha_mgmt_rt=${refreshCookie(other)}`)
        .expect(200);
      const stillDenied = await as(passwordOnly.body.accessToken).get(
        '/admin/provider-applications',
      );
      expect(stillDenied.status).toBe(403);
      expect(stillDenied.body.code).toBe('mfa_required');
      const admin = await as(upgraded.body.accessToken)
        .get('/admin/users?email=root1@example.com')
        .expect(200);
      expect(admin.body.items[0]).toMatchObject({ id: rootId, mfaEnrolled: true });
      expect(JSON.stringify(admin.body)).not.toMatch(/secret/i);
    });

    it('disables MFA with a second factor, revoking every session', async () => {
      const token = await signInWithMfa(t, 'root1@example.com');
      const codes = (
        await as(token)
          .post('/me/mfa/recovery-codes', { code: currentTotp('root1@example.com', 1) })
          .expect(200)
      ).body.recoveryCodes as string[];
      const wrong = await as(token).post('/me/mfa/totp/disable', { recoveryCode: 'aaaaa-aaaaa' });
      expect(wrong.body.code).toBe('invalid_mfa_code');
      await as(token).post('/me/mfa/totp/disable', { recoveryCode: codes[1] }).expect(204);
      await as(token).get('/me').expect(401);
      expect(await t.prisma.session.count({ where: { userId: rootId, revokedAt: null } })).toBe(0);
      expect(await t.prisma.mfaRecoveryCode.count({ where: { userId: rootId } })).toBe(0);
      const audit = await t.prisma.auditRecord.findFirstOrThrow({
        where: { action: 'mfa.disabled' },
      });
      expect(audit).toMatchObject({
        actorId: rootId,
        targetId: rootId,
        metadata: { verifiedWith: 'rec' },
      });
      const plain = await firstFactor('root1@example.com').expect(200); // no challenge any more
      const denied = await as(plain.body.accessToken).get('/admin/provider-applications');
      expect(denied.body.code).toBe('mfa_enrollment_required');
    });

    it('lets another Super Admin reset a lost authenticator, never one’s own', async () => {
      const root1 = await signInWithMfa(t, 'root1@example.com');
      const root2 = await signInWithMfa(t, 'root2@example.com');
      const root2Id = (
        await t.prisma.user.findUniqueOrThrow({ where: { email: 'root2@example.com' } })
      ).id;

      const self = await as(root1).post(`/admin/users/${rootId}/mfa/reset`);
      expect(self.status).toBe(403);
      expect(self.body.code).toBe('separation_of_duties');

      const reset = await as(root1).post(`/admin/users/${root2Id}/mfa/reset`).expect(200);
      expect(reset.body).toMatchObject({ id: root2Id, mfaEnrolled: false });
      await as(root2).get('/me').expect(401);
      const again = await as(root1).post(`/admin/users/${root2Id}/mfa/reset`);
      expect(again.body.code).toBe('mfa_not_enrolled');
      const audit = await t.prisma.auditRecord.findFirstOrThrow({ where: { action: 'mfa.reset' } });
      expect(audit).toMatchObject({ actorId: rootId, targetId: root2Id });
    });

    it('reserves the reset for Super Admins', async () => {
      const adminId = await createAccount(t, 'admin@example.com');
      const root1 = await signInWithMfa(t, 'root1@example.com');
      const root2 = await signInWithMfa(t, 'root2@example.com');
      const requested = await as(root1)
        .post('/admin/platform-role-requests', {
          targetUserId: adminId,
          action: 'grant',
          role: 'Admin',
        })
        .expect(201);
      await as(root2)
        .post(`/admin/platform-role-requests/${requested.body.id}/approve`)
        .expect(200);
      const admin = await signInWithMfa(t, 'admin@example.com');
      const customerId = await createAccount(t, 'customer@example.com');
      const response = await as(admin).post(`/admin/users/${customerId}/mfa/reset`);
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('forbidden');
    });
  });
});

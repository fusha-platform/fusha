import request from 'supertest';
import {
  AccountStatusService,
  PlatformAdministrationService,
} from '../../packages/modules/identity';
import type { AuthTestApp } from './support';
import {
  createAccount,
  createAuthTestApp,
  resetIdentityTables,
  signIn,
  signInWithMfa,
} from './support';

/** Platform roles, account administration and the ADR-0003 safeguards against PostgreSQL. */
describe('Identity & Providers: platform administration (integration)', () => {
  let t: AuthTestApp;
  const M = '/api/v1/management';
  const api = (): ReturnType<typeof request> => request(t.app.getHttpServer());
  const as = (token: string) => ({
    get: (path: string) => api().get(`${M}${path}`).set('Authorization', `Bearer ${token}`),
    post: (path: string, body?: object) =>
      api().post(`${M}${path}`).set('Authorization', `Bearer ${token}`).send(body),
  });

  let root1: string;
  let root2: string;
  let root1Id: string;
  let root2Id: string;

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
    root1Id = await createAccount(t, 'root1@example.com');
    root2Id = await createAccount(t, 'root2@example.com');
    await t.app
      .get(PlatformAdministrationService)
      .bootstrapSuperAdmins(['root1@example.com', 'root2@example.com']);
    root1 = await signInWithMfa(t, 'root1@example.com');
    root2 = await signInWithMfa(t, 'root2@example.com');
  });

  afterAll(async () => {
    await t.close();
  });

  describe('bootstrap', () => {
    it('created two audited Super Admins and refuses to run again', async () => {
      const me = await as(root1).get('/me').expect(200);
      expect(me.body.platformRoles).toEqual(['Customer', 'SuperAdmin']);
      const audit = await t.prisma.auditRecord.findMany({
        where: { action: 'platform_role.bootstrapped' },
      });
      expect(audit).toHaveLength(2);
      expect(audit.every((r) => r.actorType === 'system' && r.actorId === null)).toBe(true);
      await createAccount(t, 'third@example.com');
      await createAccount(t, 'fourth@example.com');
      await expect(
        t.app
          .get(PlatformAdministrationService)
          .bootstrapSuperAdmins(['third@example.com', 'fourth@example.com']),
      ).rejects.toMatchObject({ code: 'invalid_state_transition' });
    });

    it('needs two verified accounts', async () => {
      await resetIdentityTables(t.prisma);
      await createAccount(t, 'a@example.com');
      await createAccount(t, 'b@example.com', { verified: false });
      const service = t.app.get(PlatformAdministrationService);
      await expect(service.bootstrapSuperAdmins(['a@example.com'])).rejects.toBeDefined();
      await expect(
        service.bootstrapSuperAdmins(['a@example.com', 'b@example.com']),
      ).rejects.toBeDefined();
      expect(await t.prisma.platformRoleAssignment.count()).toBe(0);
    });
  });

  describe('platform roles with independent approval', () => {
    it('grants a role only after a different Super Admin approves', async () => {
      const targetId = await createAccount(t, 'reviewer@example.com');
      const target = await signIn(t, 'reviewer@example.com');
      const created = await as(root1)
        .post('/admin/platform-role-requests', {
          targetUserId: targetId,
          action: 'grant',
          role: 'Admin',
        })
        .expect(201);
      expect(created.body.status).toBe('Pending');
      expect((await as(target).get('/me')).body.platformRoles).toEqual(['Customer']);

      const self = await as(root1).post(`/admin/platform-role-requests/${created.body.id}/approve`);
      expect(self.status).toBe(403);
      expect(self.body.code).toBe('separation_of_duties');

      const approved = await as(root2)
        .post(`/admin/platform-role-requests/${created.body.id}/approve`)
        .expect(200);
      expect(approved.body).toMatchObject({ status: 'Approved', decidedById: root2Id });
      await as(target).get('/me').expect(401); // authz_ver bumped: the old token is stale
      const fresh = await signIn(t, 'reviewer@example.com');
      expect((await as(fresh).get('/me')).body.platformRoles).toEqual(['Customer', 'Admin']);
      const audit = await t.prisma.auditRecord.findFirstOrThrow({
        where: { action: 'platform_role.granted' },
      });
      expect(audit).toMatchObject({ actorId: root2Id, targetId });

      const twice = await as(root2).post(
        `/admin/platform-role-requests/${created.body.id}/approve`,
      );
      expect(twice.body.code).toBe('invalid_state_transition');
    });

    it('refuses self-requests, duplicates, unverified grantees and requests by Admins', async () => {
      const self = await as(root1).post('/admin/platform-role-requests', {
        targetUserId: root1Id,
        action: 'revoke',
        role: 'SuperAdmin',
      });
      expect(self.body.code).toBe('separation_of_duties');

      const unverifiedId = await createAccount(t, 'unverified@example.com', { verified: false });
      const unverified = await as(root1).post('/admin/platform-role-requests', {
        targetUserId: unverifiedId,
        action: 'grant',
        role: 'Admin',
      });
      expect(unverified.body.code).toBe('email_not_verified');

      const adminId = await createAccount(t, 'admin@example.com');
      const request1 = await as(root1)
        .post('/admin/platform-role-requests', {
          targetUserId: adminId,
          action: 'grant',
          role: 'Admin',
        })
        .expect(201);
      const duplicate = await as(root2).post('/admin/platform-role-requests', {
        targetUserId: adminId,
        action: 'grant',
        role: 'Admin',
      });
      expect(duplicate.body.code).toBe('invalid_state_transition');
      await as(root2).post(`/admin/platform-role-requests/${request1.body.id}/approve`).expect(200);

      // Admins hold no platform-role permission: no requests, no decisions (delegation ceiling).
      const admin = await signIn(t, 'admin@example.com');
      const customerId = await createAccount(t, 'customer@example.com');
      const byAdmin = await as(admin).post('/admin/platform-role-requests', {
        targetUserId: customerId,
        action: 'grant',
        role: 'Admin',
      });
      expect(byAdmin.status).toBe(403);
      expect(byAdmin.body.code).toBe('forbidden');
    });

    it('lets only the requester cancel, and never the requester reject', async () => {
      const targetId = await createAccount(t, 'x@example.com');
      const created = await as(root1)
        .post('/admin/platform-role-requests', {
          targetUserId: targetId,
          action: 'grant',
          role: 'Admin',
        })
        .expect(201);
      await as(root2).post(`/admin/platform-role-requests/${created.body.id}/cancel`).expect(403);
      const ownReject = await as(root1).post(
        `/admin/platform-role-requests/${created.body.id}/reject`,
      );
      expect(ownReject.body.code).toBe('separation_of_duties');
      await as(root1).post(`/admin/platform-role-requests/${created.body.id}/cancel`).expect(200);
      const listed = await as(root2)
        .get('/admin/platform-role-requests?status=Cancelled')
        .expect(200);
      expect(listed.body.items).toHaveLength(1);
    });

    it('revokes a Super Admin role only through a third Super Admin', async () => {
      // With two Super Admins, a revocation has no eligible approver: requester and target are excluded.
      const created = await as(root1)
        .post('/admin/platform-role-requests', {
          targetUserId: root2Id,
          action: 'revoke',
          role: 'SuperAdmin',
        })
        .expect(201);
      const byTarget = await as(root2).post(
        `/admin/platform-role-requests/${created.body.id}/approve`,
      );
      expect(byTarget.body.code).toBe('separation_of_duties');
      expect(await t.prisma.platformRoleAssignment.count({ where: { status: 'Active' } })).toBe(2);
    });
  });

  describe('account state and the last Super Admin', () => {
    it('suspends a customer: sessions revoked, audited, reactivated explicitly', async () => {
      const customerId = await createAccount(t, 'customer@example.com');
      const customer = await signIn(t, 'customer@example.com');
      const suspended = await as(root1).post(`/admin/users/${customerId}/suspend`).expect(200);
      expect(suspended.body).toMatchObject({ accountStatus: 'Suspended', platformRoles: [] });
      await as(customer).get('/me').expect(401);
      expect(await t.prisma.session.count({ where: { userId: customerId, revokedAt: null } })).toBe(
        0,
      );

      const again = await as(root1).post(`/admin/users/${customerId}/suspend`);
      expect(again.body.code).toBe('invalid_state_transition');
      await as(root1).post(`/admin/users/${customerId}/disable`).expect(200);
      const reactivated = await as(root1).post(`/admin/users/${customerId}/reactivate`).expect(200);
      expect(reactivated.body.accountStatus).toBe('Active');
      const actions = (
        await t.prisma.auditRecord.findMany({ where: { targetId: customerId } })
      ).map((r) => r.action);
      expect(actions).toEqual(['account.suspended', 'account.disabled', 'account.reactivated']);
    });

    it('applies the delegation ceiling and forbids acting on oneself', async () => {
      const adminId = await createAccount(t, 'admin@example.com');
      const request1 = await as(root1)
        .post('/admin/platform-role-requests', {
          targetUserId: adminId,
          action: 'grant',
          role: 'Admin',
        })
        .expect(201);
      await as(root2).post(`/admin/platform-role-requests/${request1.body.id}/approve`).expect(200);
      const admin = await signInWithMfa(t, 'admin@example.com');
      const otherAdminId = await createAccount(t, 'admin2@example.com');
      const request2 = await as(root1)
        .post('/admin/platform-role-requests', {
          targetUserId: otherAdminId,
          action: 'grant',
          role: 'Admin',
        })
        .expect(201);
      await as(root2).post(`/admin/platform-role-requests/${request2.body.id}/approve`).expect(200);

      expect((await as(admin).post(`/admin/users/${root1Id}/suspend`)).body.code).toBe('forbidden');
      expect((await as(admin).post(`/admin/users/${otherAdminId}/suspend`)).body.code).toBe(
        'forbidden',
      );
      expect((await as(admin).post(`/admin/users/${adminId}/suspend`)).body.code).toBe(
        'separation_of_duties',
      );
      const customerId = await createAccount(t, 'c@example.com');
      await as(admin).post(`/admin/users/${customerId}/suspend`).expect(200);
      const found = await as(admin).get('/admin/users?email=C@Example.com').expect(200);
      expect(found.body.items).toEqual([
        expect.objectContaining({ id: customerId, accountStatus: 'Suspended' }),
      ]);
    });

    it('never leaves the platform without an active Super Admin, even concurrently', async () => {
      // Each Super Admin tries to suspend the other at the same time: exactly one may win.
      const results = await Promise.all([
        as(root1).post(`/admin/users/${root2Id}/suspend`),
        as(root2).post(`/admin/users/${root1Id}/suspend`),
      ]);
      const statuses = results.map((r) => r.status).sort();
      expect(statuses[0]).toBe(200);
      expect([401, 409]).toContain(statuses[1]); // the loser is refused or already signed out
      const active = await t.prisma.platformRoleAssignment.count({
        where: { role: 'SuperAdmin', status: 'Active', user: { accountStatus: 'Active' } },
      });
      expect(active).toBe(1);
    });

    it('refuses to suspend the last Super Admin through the service as well', async () => {
      await t.app
        .get(AccountStatusService)
        .setAccountStatus(root2Id, 'Suspended', { type: 'system' });
      await expect(
        t.app.get(AccountStatusService).setAccountStatus(root1Id, 'Disabled', { type: 'system' }),
      ).rejects.toMatchObject({ code: 'last_super_admin' });
    });

    it('keeps audit records append-only', async () => {
      const before = await t.prisma.auditRecord.count();
      expect(before).toBeGreaterThan(0);
      await expect(
        t.prisma.auditRecord.updateMany({ data: { action: 'tampered' } }),
      ).rejects.toBeDefined();
      await expect(t.prisma.auditRecord.deleteMany()).rejects.toBeDefined();
      expect(await t.prisma.auditRecord.count()).toBe(before);
    });
  });

  it('refuses platform administration to customers and unverified accounts', async () => {
    await createAccount(t, 'customer@example.com');
    const customer = await signIn(t, 'customer@example.com');
    for (const path of [
      '/admin/provider-applications',
      '/admin/platform-role-requests',
      '/admin/users?email=a@b.co',
    ]) {
      const response = await as(customer).get(path);
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('forbidden');
    }
    await t.prisma.user.update({ where: { id: root1Id }, data: { emailVerifiedAt: null } });
    const unverified = await as(root1).get('/admin/provider-applications');
    expect(unverified.body.code).toBe('email_not_verified');
  });
});

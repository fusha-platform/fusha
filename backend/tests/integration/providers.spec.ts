import request from 'supertest';
import { PlatformAdministrationService } from '../../packages/modules/identity';
import { OutboxService } from '../../packages/shared/src/outbox/outbox.service';
import type { AuthTestApp } from './support';
import {
  createAccount,
  createAuthTestApp,
  resetIdentityTables,
  signIn,
  signInWithMfa,
} from './support';

/**
 * Provider applications, organizations, memberships and branches against PostgreSQL
 * (contracts: management/paths/provider-applications.yaml, organizations.yaml,
 * organization-memberships.yaml, my-memberships.yaml, admin.yaml).
 */
describe('Identity & Providers: providers (integration)', () => {
  let t: AuthTestApp;
  const M = '/api/v1/management';
  const api = (): ReturnType<typeof request> => request(t.app.getHttpServer());
  const as = (token: string) => ({
    get: (path: string) => api().get(`${M}${path}`).set('Authorization', `Bearer ${token}`),
    post: (path: string, body?: object) =>
      api().post(`${M}${path}`).set('Authorization', `Bearer ${token}`).send(body),
    put: (path: string, body: object) =>
      api().put(`${M}${path}`).set('Authorization', `Bearer ${token}`).send(body),
  });

  let admin: string;
  let applicant: string;
  let applicantId: string;

  /** Two bootstrap Super Admins plus an Admin reviewer, and a verified applicant. */
  async function seed(): Promise<void> {
    await createAccount(t, 'root1@example.com');
    await createAccount(t, 'root2@example.com');
    await t.app
      .get(PlatformAdministrationService)
      .bootstrapSuperAdmins(['root1@example.com', 'root2@example.com']);
    admin = await signInWithMfa(t, 'root1@example.com');
    applicantId = await createAccount(t, 'owner@example.com');
    applicant = await signIn(t, 'owner@example.com');
  }

  async function approvedOrganization(
    type: 'Business' | 'Organizer' = 'Business',
    ownerToken = applicant,
  ): Promise<{ organizationId: string; ownerToken: string; applicationId: string }> {
    const created = await as(ownerToken)
      .post('/provider-applications', { organizationType: type, name: `${type} One` })
      .expect(201);
    const applicationId = created.body.id as string;
    await as(ownerToken).post(`/provider-applications/${applicationId}/submit`).expect(200);
    const approved = await as(admin)
      .post(`/admin/provider-applications/${applicationId}/approve`)
      .expect(200);
    const owner = await t.prisma.user.findFirstOrThrow({
      where: { id: approved.body.applicantUserId },
    });
    // Approval bumped the owner's authz_ver: their old token is stale, so sign in again.
    return {
      organizationId: approved.body.organizationId as string,
      ownerToken: await signIn(t, owner.email),
      applicationId,
    };
  }

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
    t.sent.length = 0;
    await seed();
  });

  afterAll(async () => {
    await t.close();
  });

  describe('provider applications', () => {
    it('runs Draft, Changes Requested, resubmission and approval, keeping the review history', async () => {
      const draft = await as(applicant)
        .post('/provider-applications', {
          organizationType: 'Business',
          name: 'Jericho Adventures',
        })
        .expect(201);
      expect(draft.body).toMatchObject({
        status: 'Draft',
        organizationType: 'Business',
        reviews: [],
      });
      const id = draft.body.id as string;

      await as(applicant)
        .put(`/provider-applications/${id}`, {
          name: 'Jericho Adventures',
          contactPhone: '+970599000000',
        })
        .expect(200);
      await as(applicant).post(`/provider-applications/${id}/submit`).expect(200);
      const changes = await as(admin)
        .post(`/admin/provider-applications/${id}/request-changes`, { notes: 'Add a description.' })
        .expect(200);
      expect(changes.body.status).toBe('ChangesRequested');

      await as(applicant)
        .put(`/provider-applications/${id}`, {
          name: 'Jericho Adventures',
          description: 'Desert hikes.',
        })
        .expect(200);
      await as(applicant).post(`/provider-applications/${id}/submit`).expect(200);
      const approved = await as(admin)
        .post(`/admin/provider-applications/${id}/approve`)
        .expect(200);

      expect(approved.body).toMatchObject({ status: 'Approved', description: 'Desert hikes.' });
      expect(approved.body.reviews.map((r: { decision: string }) => r.decision)).toEqual([
        'ChangesRequested',
        'Approved',
      ]);
      const organization = await t.prisma.organization.findUniqueOrThrow({
        where: { id: approved.body.organizationId },
        include: { memberships: true },
      });
      expect(organization).toMatchObject({
        type: 'Business',
        name: 'Jericho Adventures',
        status: 'Approved',
      });
      expect(organization.memberships).toEqual([
        expect.objectContaining({ userId: applicantId, role: 'Owner', status: 'Active' }),
      ]);
      const actions = (await t.prisma.auditRecord.findMany({ orderBy: { createdAt: 'asc' } }))
        .map((r) => r.action)
        .filter((a) => a.startsWith('provider_application'));
      expect(actions).toEqual([
        'provider_application.submitted',
        'provider_application.changes_requested',
        'provider_application.submitted',
        'provider_application.approved',
      ]);
    });

    it('stales the applicant token on approval and shows the new Owner membership', async () => {
      const { organizationId, ownerToken } = await approvedOrganization();
      await as(applicant).get('/me').expect(401); // authz_ver changed
      const mine = await as(ownerToken).get('/me/memberships').expect(200);
      expect(mine.body).toMatchObject({
        items: [
          {
            role: 'Owner',
            status: 'Active',
            organization: { id: organizationId, type: 'Business' },
          },
        ],
        nextCursor: null,
      });
    });

    it('approves idempotently: a repeat creates nothing and returns the same organization', async () => {
      const { applicationId, organizationId } = await approvedOrganization();
      const again = await as(admin)
        .post(`/admin/provider-applications/${applicationId}/approve`)
        .expect(200);
      expect(again.body.organizationId).toBe(organizationId);
      expect(await t.prisma.organization.count()).toBe(1);
      expect(await t.prisma.membership.count()).toBe(1);
      expect(await t.prisma.providerApplicationReview.count()).toBe(1);
      expect(
        await t.prisma.outboxEvent.count({
          where: { type: 'providers.email.application_decided' },
        }),
      ).toBe(1);
    });

    it('serializes concurrent approvals into one organization', async () => {
      const second = await signInWithMfa(t, 'root2@example.com');
      const created = await as(applicant)
        .post('/provider-applications', { organizationType: 'Organizer', name: 'Trail Club' })
        .expect(201);
      await as(applicant).post(`/provider-applications/${created.body.id}/submit`).expect(200);
      const results = await Promise.all(
        [admin, second].map((token) =>
          as(token).post(`/admin/provider-applications/${created.body.id}/approve`),
        ),
      );
      expect(results.map((r) => r.status)).toEqual([200, 200]);
      expect(results[0]?.body.organizationId).toBe(results[1]?.body.organizationId);
      expect(await t.prisma.organization.count()).toBe(1);
      expect(await t.prisma.membership.count()).toBe(1);
    });

    it('is atomic: a failure after the organization insert leaves no partial state', async () => {
      const created = await as(applicant)
        .post('/provider-applications', { organizationType: 'Business', name: 'Atomic' })
        .expect(201);
      await as(applicant).post(`/provider-applications/${created.body.id}/submit`).expect(200);
      const spy = jest
        .spyOn(t.app.get(OutboxService), 'enqueue')
        .mockRejectedValueOnce(new Error('simulated failure'));
      await as(admin).post(`/admin/provider-applications/${created.body.id}/approve`).expect(500);
      spy.mockRestore();

      expect(await t.prisma.organization.count()).toBe(0);
      expect(await t.prisma.membership.count()).toBe(0);
      expect(await t.prisma.providerApplicationReview.count()).toBe(0);
      const application = await t.prisma.providerApplication.findUniqueOrThrow({
        where: { id: created.body.id },
      });
      expect(application).toMatchObject({ status: 'PendingReview', organizationId: null });
      await as(admin).post(`/admin/provider-applications/${created.body.id}/approve`).expect(200);
    });

    it('requires a verified email to submit', async () => {
      await createAccount(t, 'new@example.com', { verified: false });
      const token = await signIn(t, 'new@example.com');
      const created = await as(token)
        .post('/provider-applications', { organizationType: 'Organizer', name: 'Unverified' })
        .expect(201);
      const response = await as(token).post(`/provider-applications/${created.body.id}/submit`);
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('email_not_verified');
    });

    it('allows one open application per type, and a new one after rejection', async () => {
      const first = await as(applicant)
        .post('/provider-applications', { organizationType: 'Business', name: 'A' })
        .expect(201);
      const duplicate = await as(applicant).post('/provider-applications', {
        organizationType: 'Business',
        name: 'B',
      });
      expect(duplicate.status).toBe(409);
      expect(duplicate.body.code).toBe('open_application_exists');
      await as(applicant)
        .post('/provider-applications', { organizationType: 'Organizer', name: 'C' })
        .expect(201);

      await as(applicant).post(`/provider-applications/${first.body.id}/submit`).expect(200);
      const rejected = await as(admin)
        .post(`/admin/provider-applications/${first.body.id}/reject`, { notes: 'Not verifiable.' })
        .expect(200);
      expect(rejected.body.status).toBe('Rejected');
      await as(applicant)
        .post('/provider-applications', { organizationType: 'Business', name: 'B' })
        .expect(201);
    });

    it('keeps Withdrawn and Rejected final and refuses edits outside Draft and Changes Requested', async () => {
      const created = await as(applicant)
        .post('/provider-applications', { organizationType: 'Business', name: 'A' })
        .expect(201);
      const id = created.body.id as string;
      await as(applicant).post(`/provider-applications/${id}/submit`).expect(200);
      const edit = await as(applicant).put(`/provider-applications/${id}`, { name: 'Changed' });
      expect(edit.body.code).toBe('invalid_state_transition');
      await as(applicant).post(`/provider-applications/${id}/withdraw`).expect(200);
      for (const action of ['submit', 'withdraw']) {
        const response = await as(applicant).post(`/provider-applications/${id}/${action}`);
        expect(response.status).toBe(409);
      }
      const review = await as(admin).post(`/admin/provider-applications/${id}/approve`);
      expect(review.body.code).toBe('invalid_state_transition');
    });

    it('isolates applications: others get 404, reviewers never see Drafts', async () => {
      const created = await as(applicant)
        .post('/provider-applications', { organizationType: 'Business', name: 'Private' })
        .expect(201);
      await createAccount(t, 'other@example.com');
      const other = await signIn(t, 'other@example.com');
      await as(other).get(`/provider-applications/${created.body.id}`).expect(404);
      await as(other)
        .put(`/provider-applications/${created.body.id}`, { name: 'Hijack' })
        .expect(404);
      await as(admin).get(`/admin/provider-applications/${created.body.id}`).expect(404);
      const queue = await as(admin).get('/admin/provider-applications').expect(200);
      expect(queue.body.items).toEqual([]);
    });

    it('refuses review by a customer and self-review by an admin applicant', async () => {
      const created = await as(applicant)
        .post('/provider-applications', { organizationType: 'Business', name: 'A' })
        .expect(201);
      await as(applicant).post(`/provider-applications/${created.body.id}/submit`).expect(200);
      const customer = await as(applicant).post(
        `/admin/provider-applications/${created.body.id}/approve`,
      );
      expect(customer.status).toBe(403);
      expect(customer.body.code).toBe('forbidden');

      const own = await as(admin)
        .post('/provider-applications', { organizationType: 'Organizer', name: 'Mine' })
        .expect(201);
      await as(admin).post(`/provider-applications/${own.body.id}/submit`).expect(200);
      const self = await as(admin).post(`/admin/provider-applications/${own.body.id}/approve`);
      expect(self.status).toBe(403);
      expect(self.body.code).toBe('separation_of_duties');
    });

    it('emails the applicant once through the outbox, in Arabic and English', async () => {
      await approvedOrganization();
      await t.dispatcher.dispatchBatch();
      await t.dispatcher.dispatchBatch();
      const decided = t.sent.filter((m) => m.subject.includes('application for'));
      expect(decided).toHaveLength(1);
      expect(decided[0]).toMatchObject({ to: 'owner@example.com' });
      expect(decided[0]?.text).toContain('تمت الموافقة على طلبك');
      expect(decided[0]?.text).toContain('Your application was approved.');
    });
  });

  describe('organizations, memberships and branches', () => {
    let organizationId: string;
    let owner: string;
    let staff: string;
    let staffMembershipId: string;

    beforeEach(async () => {
      ({ organizationId, ownerToken: owner } = await approvedOrganization());
      const staffId = await createAccount(t, 'staff@example.com');
      const invited = await as(owner)
        .post(`/providers/${organizationId}/memberships`, { email: 'staff@example.com' })
        .expect(201);
      expect(invited.body).toMatchObject({ userId: staffId, role: 'Staff', status: 'Pending' });
      staffMembershipId = invited.body.id as string;
      staff = await signIn(t, 'staff@example.com');
      await as(staff).post(`/me/memberships/${staffMembershipId}/accept`).expect(200);
      staff = await signIn(t, 'staff@example.com'); // accepting bumped authz_ver
    });

    it('lets the Owner read and update the profile, and Staff only read', async () => {
      await as(owner)
        .put(`/providers/${organizationId}`, {
          name: 'Renamed',
          contactEmail: 'hi@renamed.example',
        })
        .expect(200);
      const read = await as(staff).get(`/providers/${organizationId}`).expect(200);
      expect(read.body).toMatchObject({ name: 'Renamed', type: 'Business', status: 'Approved' });
      const update = await as(staff).put(`/providers/${organizationId}`, { name: 'Staff edit' });
      expect(update.status).toBe(403);
      expect(update.body.code).toBe('forbidden');
      await as(staff).get(`/providers/${organizationId}/memberships`).expect(403);
      await as(staff)
        .post(`/providers/${organizationId}/branches`, { name: 'X', country: 'PS', city: 'Nablus' })
        .expect(403);
    });

    it('hides other organizations and their resources (cross-organization isolation)', async () => {
      await createAccount(t, 'owner2@example.com');
      const other = await approvedOrganization('Business', await signIn(t, 'owner2@example.com'));
      const branch = await as(other.ownerToken)
        .post(`/providers/${other.organizationId}/branches`, {
          name: 'B',
          country: 'PS',
          city: 'Hebron',
        })
        .expect(201);
      const ownerMembership = await t.prisma.membership.findFirstOrThrow({
        where: { organizationId: other.organizationId },
      });

      // Not a member: every route of the other organization answers 404.
      await as(owner).get(`/providers/${other.organizationId}`).expect(404);
      await as(owner).get(`/providers/${other.organizationId}/branches`).expect(404);
      await as(owner)
        .post(`/providers/${other.organizationId}/memberships/${ownerMembership.id}/revoke`)
        .expect(404);
      // Resource-ID substitution: the other organization's ids through my own organization.
      await as(owner)
        .put(`/providers/${organizationId}/branches/${branch.body.id}`, {
          name: 'X',
          country: 'PS',
          city: 'X',
        })
        .expect(404);
      await as(owner)
        .post(`/providers/${organizationId}/memberships/${ownerMembership.id}/suspend`)
        .expect(404);
      // A malformed organization id is a validation error, not a lookup.
      const malformed = await as(owner).get('/providers/not-a-uuid');
      expect(malformed.body.code).toBe('validation_failed');
    });

    it('invites existing accounts only, once', async () => {
      const unknown = await as(owner).post(`/providers/${organizationId}/memberships`, {
        email: 'nobody@example.com',
      });
      expect(unknown.status).toBe(404);
      expect(unknown.body.code).toBe('invitee_not_found');
      const again = await as(owner).post(`/providers/${organizationId}/memberships`, {
        email: 'staff@example.com',
      });
      expect(again.status).toBe(409);
      expect(again.body.code).toBe('membership_exists');
      await t.dispatcher.dispatchBatch();
      expect(
        t.sent.some((m) => m.to === 'staff@example.com' && m.subject.includes('invitation')),
      ).toBe(true);
    });

    it('needs a verified email to accept, and only the invitee can answer', async () => {
      await createAccount(t, 'late@example.com', { verified: false });
      const invited = await as(owner)
        .post(`/providers/${organizationId}/memberships`, { email: 'late@example.com' })
        .expect(201);
      const late = await signIn(t, 'late@example.com');
      const accept = await as(late).post(`/me/memberships/${invited.body.id}/accept`);
      expect(accept.body.code).toBe('email_not_verified');
      await as(staff).post(`/me/memberships/${invited.body.id}/decline`).expect(404);
      const declined = await as(late)
        .post(`/me/memberships/${invited.body.id}/decline`)
        .expect(200);
      expect(declined.body.status).toBe('Revoked');
    });

    it('suspends Staff with immediate effect, and protects the Owner membership', async () => {
      const suspended = await as(owner)
        .post(`/providers/${organizationId}/memberships/${staffMembershipId}/suspend`)
        .expect(200);
      expect(suspended.body.status).toBe('Suspended');
      await as(staff).get(`/providers/${organizationId}`).expect(401); // stale authz_ver
      const fresh = await signIn(t, 'staff@example.com');
      await as(fresh).get(`/providers/${organizationId}`).expect(404); // no Active membership

      await as(owner)
        .post(`/providers/${organizationId}/memberships/${staffMembershipId}/reactivate`)
        .expect(200);
      await as(await signIn(t, 'staff@example.com'))
        .get(`/providers/${organizationId}`)
        .expect(200);

      const ownerMembership = await t.prisma.membership.findFirstOrThrow({
        where: { organizationId, role: 'Owner' },
      });
      const self = await as(owner).post(
        `/providers/${organizationId}/memberships/${ownerMembership.id}/revoke`,
      );
      expect(self.status).toBe(403);
      expect(await t.prisma.membership.count({ where: { role: 'Owner', status: 'Active' } })).toBe(
        1,
      );
      const audit = await t.prisma.auditRecord.findMany({ where: { targetId: staffMembershipId } });
      expect(audit.map((r) => r.action)).toEqual(
        expect.arrayContaining([
          'membership.invited',
          'membership.accepted',
          'membership.suspended',
        ]),
      );
    });

    it('manages branches with cursor pagination and valid transitions', async () => {
      for (const name of ['One', 'Two', 'Three']) {
        await as(owner)
          .post(`/providers/${organizationId}/branches`, { name, country: 'PS', city: 'Ramallah' })
          .expect(201);
      }
      const first = await as(staff)
        .get(`/providers/${organizationId}/branches?limit=2`)
        .expect(200);
      expect(first.body.items.map((b: { name: string }) => b.name)).toEqual(['Three', 'Two']);
      expect(typeof first.body.nextCursor).toBe('string');
      const second = await as(staff)
        .get(`/providers/${organizationId}/branches?limit=2&cursor=${first.body.nextCursor}`)
        .expect(200);
      expect(second.body).toMatchObject({ items: [{ name: 'One' }], nextCursor: null });
      const badCursor = await as(staff).get(`/providers/${organizationId}/branches?cursor=abc`);
      expect(badCursor.body.code).toBe('invalid_cursor');

      const branchId = second.body.items[0].id as string;
      await as(owner)
        .post(`/providers/${organizationId}/branches/${branchId}/deactivate`)
        .expect(200);
      const twice = await as(owner).post(
        `/providers/${organizationId}/branches/${branchId}/deactivate`,
      );
      expect(twice.body.code).toBe('invalid_state_transition');
      await as(owner)
        .post(`/providers/${organizationId}/branches/${branchId}/activate`)
        .expect(200);
    });

    it('refuses branches for Organizer organizations', async () => {
      await createAccount(t, 'organizer@example.com');
      const organizer = await approvedOrganization(
        'Organizer',
        await signIn(t, 'organizer@example.com'),
      );
      const response = await as(organizer.ownerToken).post(
        `/providers/${organizer.organizationId}/branches`,
        { name: 'Base', country: 'PS', city: 'Bethlehem' },
      );
      expect(response.status).toBe(409);
      expect(response.body.code).toBe('branches_not_supported');
    });

    it('makes suspended organizations read-only', async () => {
      await t.prisma.organization.update({
        where: { id: organizationId },
        data: { status: 'Suspended' },
      });
      await as(owner).get(`/providers/${organizationId}`).expect(200);
      const write = await as(owner).put(`/providers/${organizationId}`, { name: 'Nope' });
      expect(write.status).toBe(403);
    });
  });
});

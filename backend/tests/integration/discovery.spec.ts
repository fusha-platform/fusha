import request from 'supertest';
import type { AuthTestApp } from './support';
import { createAccount, createAuthTestApp, resetIdentityTables, signIn } from './support';

/** Publication lifecycle and public customer discovery (contracts: management activities, customer discovery). */
describe('Catalog: publication lifecycle and customer discovery (integration)', () => {
  let t: AuthTestApp;
  const M = '/api/v1/management';
  const C = '/api/v1/customer';
  const api = (): ReturnType<typeof request> => request(t.app.getHttpServer());
  const as = (token: string) => ({
    get: (path: string) => api().get(`${M}${path}`).set('Authorization', `Bearer ${token}`),
    post: (path: string, body: object = {}) =>
      api().post(`${M}${path}`).set('Authorization', `Bearer ${token}`).send(body),
    put: (path: string, body: object) =>
      api().put(`${M}${path}`).set('Authorization', `Bearer ${token}`).send(body),
  });
  const locales = ['ar-JO', 'ar-PS', 'ar-SA', 'en'];

  let orgId: string;
  let otherOrgId: string;
  let owner: string;
  let staff: string;
  let otherOwner: string;

  const base = (id: string, organizationId = orgId): string =>
    `/providers/${organizationId}/activities/${id}`;

  async function organization(userId: string, role: 'Owner' | 'Staff', id?: string) {
    const created = await t.prisma.organization.create({
      data: {
        type: 'Business',
        name: 'Provider',
        memberships: { create: { userId, role, status: 'Active' } },
      },
    });
    if (id)
      await t.prisma.membership.create({
        data: { organizationId: created.id, userId: id, role: 'Staff', status: 'Active' },
      });
    return created.id;
  }

  async function draft(
    organizationId = orgId,
    token = owner,
    title = 'Sunrise hike',
  ): Promise<string> {
    const response = await as(token)
      .post(`/providers/${organizationId}/activities`, {
        localizations: locales.map((locale) => ({
          locale,
          title: `${title} ${locale}`,
          description: `d ${locale}`,
        })),
      })
      .expect(201);
    return response.body.id as string;
  }

  async function ready(id: string, code = 'events', organizationId = orgId, token = owner) {
    const category = await t.prisma.activityCategory.findUniqueOrThrow({ where: { code } });
    await as(token)
      .put(`${base(id, organizationId)}/categories/primary`, { categoryId: category.id })
      .expect(200);
  }

  async function published(title = 'Sunrise hike', code = 'events'): Promise<string> {
    const id = await draft(orgId, owner, title);
    await ready(id, code);
    await as(owner)
      .post(`${base(id)}/submit`)
      .expect(200);
    await as(owner)
      .post(`${base(id)}/publish`)
      .expect(200);
    return id;
  }

  const code = (r: { status: number; body: { code?: string } }): [number, string | undefined] => [
    r.status,
    r.body.code,
  ];

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
    const ownerId = await createAccount(t, 'owner@example.com');
    const staffId = await createAccount(t, 'staff@example.com');
    const otherId = await createAccount(t, 'other@example.com');
    orgId = await organization(ownerId, 'Owner', staffId);
    otherOrgId = await organization(otherId, 'Owner');
    owner = await signIn(t, 'owner@example.com');
    staff = await signIn(t, 'staff@example.com');
    otherOwner = await signIn(t, 'other@example.com');
  });

  afterAll(async () => {
    await t.close();
  });

  it('walks Draft, Submitted, Published, Unpublished and republishes', async () => {
    const id = await draft();
    await ready(id);
    expect(
      (
        await as(owner)
          .post(`${base(id)}/submit`)
          .expect(200)
      ).body.status,
    ).toBe('Submitted');
    const pub = await as(owner)
      .post(`${base(id)}/publish`)
      .expect(200);
    expect(pub.body).toMatchObject({ status: 'Published', publishedAt: expect.any(String) });
    expect(
      (
        await as(owner)
          .post(`${base(id)}/unpublish`)
          .expect(200)
      ).body.status,
    ).toBe('Unpublished');
    expect(
      (
        await as(owner)
          .post(`${base(id)}/publish`)
          .expect(200)
      ).body.status,
    ).toBe('Published');
    expect(await t.prisma.auditRecord.count({ where: { action: 'activity.published' } })).toBe(2);
  });

  it('rejects invalid transitions and not-ready activities with 409', async () => {
    const id = await draft();
    expect(code(await as(owner).post(`${base(id)}/submit`))).toEqual([409, 'activity_not_ready']);
    expect(code(await as(owner).post(`${base(id)}/publish`))).toEqual([
      409,
      'invalid_state_transition',
    ]);
    expect(code(await as(owner).post(`${base(id)}/unpublish`))).toEqual([
      409,
      'invalid_state_transition',
    ]);
    await ready(id);
    await as(owner)
      .post(`${base(id)}/submit`)
      .expect(200);
    expect(code(await as(owner).post(`${base(id)}/submit`))).toEqual([
      409,
      'invalid_state_transition',
    ]);
    await t.prisma.activityCategory.update({
      where: { code: 'events' },
      data: { status: 'Disabled' },
    });
    expect(code(await as(owner).post(`${base(id)}/publish`))).toEqual([409, 'activity_not_ready']);
    await t.prisma.activityCategory.update({
      where: { code: 'events' },
      data: { status: 'Active' },
    });
  });

  it('authorizes: Staff 403, other organization 404, suspended organization 403', async () => {
    const id = await draft();
    await ready(id);
    for (const action of ['submit', 'publish', 'unpublish']) {
      expect(code(await as(staff).post(`${base(id)}/${action}`))).toEqual([403, 'forbidden']);
      expect(code(await as(otherOwner).post(`${base(id)}/${action}`))).toEqual([404, 'not_found']);
      expect(code(await as(otherOwner).post(base(id, otherOrgId) + `/${action}`))).toEqual([
        404,
        'not_found',
      ]);
    }
    await as(owner)
      .post(`${base(id)}/submit`)
      .expect(200);
    await t.prisma.organization.update({ where: { id: orgId }, data: { status: 'Suspended' } });
    expect(code(await as(owner).post(`${base(id)}/publish`))).toEqual([403, 'forbidden']);
  });

  it('blocks edits while Published and returns Submitted to Draft on edit', async () => {
    const id = await draft();
    await ready(id);
    await as(owner)
      .post(`${base(id)}/submit`)
      .expect(200);
    const edited = await as(owner)
      .put(`${base(id)}/localizations/en`, { title: 'New' })
      .expect(200);
    expect(edited.body.status).toBe('Draft');
    await as(owner)
      .post(`${base(id)}/submit`)
      .expect(200);
    await as(owner)
      .post(`${base(id)}/publish`)
      .expect(200);
    expect(code(await as(owner).put(`${base(id)}/localizations/en`, { title: 'X' }))).toEqual([
      409,
      'invalid_state_transition',
    ]);
  });

  it('sets the location only to an Active branch of the same organization', async () => {
    const id = await draft();
    const branch = await t.prisma.branch.create({
      data: {
        organizationId: orgId,
        name: 'Main',
        country: 'PS',
        city: 'Ramallah',
        latitude: 31.9,
        longitude: 35.2,
      },
    });
    const foreign = await t.prisma.branch.create({
      data: { organizationId: otherOrgId, name: 'F', country: 'PS', city: 'Gaza' },
    });
    expect(code(await as(owner).put(`${base(id)}/location`, { branchId: foreign.id }))).toEqual([
      400,
      'unknown_branch',
    ]);
    const inactive = await t.prisma.branch.create({
      data: { organizationId: orgId, name: 'I', country: 'PS', city: 'Nablus', status: 'Inactive' },
    });
    for (const branchId of [inactive.id, '00000000-0000-4000-8000-000000000000']) {
      expect(code(await as(owner).put(`${base(id)}/location`, { branchId }))).toEqual([
        400,
        'unknown_branch',
      ]);
    }
    expect(
      (
        await as(owner)
          .put(`${base(id)}/location`, { branchId: branch.id })
          .expect(200)
      ).body.branchId,
    ).toBe(branch.id);
    expect(
      (
        await as(owner)
          .put(`${base(id)}/location`, { branchId: null })
          .expect(200)
      ).body.branchId,
    ).toBeUndefined();
    expect(code(await as(owner).put(`${base(id)}/location`, { branchId: 'nope' }))).toEqual([
      400,
      'validation_failed',
    ]);
  });

  describe('customer discovery', () => {
    const list = (query = '', lang?: string) =>
      api()
        .get(`${C}/activities${query}`)
        .set(lang ? { 'Accept-Language': lang } : {});

    it('lists only published, public activities and never drafts', async () => {
      const live = await published('Live');
      await draft(orgId, owner, 'Draft');
      const submitted = await draft(orgId, owner, 'Sub');
      await ready(submitted);
      await as(owner)
        .post(`${base(submitted)}/submit`)
        .expect(200);
      const gone = await published('Gone');
      await as(owner)
        .post(`${base(gone)}/unpublish`)
        .expect(200);
      const res = await list().expect(200);
      expect(res.body.items.map((i: { id: string }) => i.id)).toEqual([live]);
      await api().get(`${C}/activities/${gone}`).expect(404);
      await api().get(`${C}/activities/${submitted}`).expect(404);
      await api().get(`${C}/activities/00000000-0000-4000-8000-000000000000`).expect(404);
      const detail = await api().get(`${C}/activities/${live}`).expect(200);
      expect(detail.body).toMatchObject({
        id: live,
        provider: { name: 'Provider' },
        primaryCategory: { code: 'events' },
      });
    });

    it('keeps showing the pinned version after later edits and hides a suspended organization', async () => {
      const id = await published('Pinned');
      await as(owner)
        .post(`${base(id)}/unpublish`)
        .expect(200);
      await as(owner)
        .put(`${base(id)}/localizations/en`, { title: 'Edited secretly' })
        .expect(200);
      expect((await api().get(`${C}/activities`).expect(200)).body.items).toEqual([]);
      await as(owner)
        .post(`${base(id)}/publish`)
        .expect(200);
      expect(
        (await api().get(`${C}/activities/${id}`).set('Accept-Language', 'en').expect(200)).body
          .title,
      ).toBe('Edited secretly');
      await t.prisma.organization.update({ where: { id: orgId }, data: { status: 'Suspended' } });
      expect((await list().expect(200)).body.items).toEqual([]);
      await api().get(`${C}/activities/${id}`).expect(404);
    });

    it('resolves the locale by Accept-Language with fallbacks', async () => {
      const id = await published('T');
      const get = async (lang?: string) =>
        (
          await api()
            .get(`${C}/activities/${id}`)
            .set(lang ? { 'Accept-Language': lang } : {})
            .expect(200)
        ).body;
      expect(await get('ar-PS')).toMatchObject({ locale: 'ar-PS', title: 'T ar-PS' });
      expect(await get('fr, ar-jo;q=0.5')).toMatchObject({ locale: 'ar-JO' });
      expect(await get('fr')).toMatchObject({ locale: 'en' });
      expect(await get()).toMatchObject({ locale: 'en' });
    });

    it('filters by category, city and title, sorts and paginates', async () => {
      const branch = await t.prisma.branch.create({
        data: { organizationId: orgId, name: 'B', country: 'PS', city: 'Nablus' },
      });
      const a = await published('Alpha', 'events');
      const b = await published('Beta', 'sports');
      const c = await published('Gamma', 'sports');
      await as(owner)
        .post(`${base(c)}/unpublish`)
        .expect(200);
      await as(owner)
        .put(`${base(c)}/location`, { branchId: branch.id })
        .expect(200);
      await as(owner)
        .post(`${base(c)}/publish`)
        .expect(200);
      const ids = async (q: string) =>
        (await list(q).expect(200)).body.items.map((i: { id: string }) => i.id);
      expect(await ids('')).toEqual([c, b, a]);
      expect(await ids('?sort=oldest')).toEqual([a, b, c]);
      expect(await ids('?category=sports')).toEqual([c, b]);
      expect(await ids('?city=nablus')).toEqual([c]);
      expect(await ids('?q=ALPHA')).toEqual([a]);
      expect((await list('?city=nablus').expect(200)).body.items[0].location).toMatchObject({
        name: 'B',
        city: 'Nablus',
      });
      const first = (await list('?limit=2').expect(200)).body;
      expect(first.items.map((i: { id: string }) => i.id)).toEqual([c, b]);
      const second = (await list(`?limit=2&cursor=${first.nextCursor}`).expect(200)).body;
      expect(second.items.map((i: { id: string }) => i.id)).toEqual([a]);
      expect(second.nextCursor).toBeNull();
      for (const bad of ['?cursor=zzz', '?limit=0', '?sort=price', '?limit=101']) {
        await list(bad).expect(400);
      }
    });

    it('is read-only for customers', async () => {
      const id = await published();
      await api().post(`${C}/activities`).send({}).expect(404);
      await api().put(`${C}/activities/${id}`).send({}).expect(404);
    });
  });
});

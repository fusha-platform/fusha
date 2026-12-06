import request from 'supertest';
import type { AuthTestApp } from './support';
import {
  createAccount,
  createAuthTestApp,
  resetIdentityTables,
  signIn,
  signInWithMfa,
} from './support';

describe('Platform promotions: banners, stories and media (integration)', () => {
  let t: AuthTestApp;
  const M = '/api/v1/management';
  const A = `${M}/admin`;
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

  let admin: string;
  let superAdmin: string;
  let owner: string;
  let staff: string;
  let orgId: string;
  let seq = 0;

  const platformImage = (name = `p${++seq}`) => ({
    type: 'Image',
    storageKey: `platform/${name}.jpg`,
    mimeType: 'image/jpeg',
    width: 1200,
    height: 400,
  });

  async function platformMedia(token = admin, body: object = platformImage()): Promise<string> {
    return (await as(token).post('/admin/media', body).expect(201)).body.id as string;
  }

  async function publishedActivity(): Promise<string> {
    const created = await as(owner)
      .post(`/providers/${orgId}/activities`, {
        localizations: locales.map((locale) => ({ locale, title: `Hike ${locale}` })),
      })
      .expect(201);
    const id = created.body.id as string;
    const category = await t.prisma.activityCategory.findUniqueOrThrow({
      where: { code: 'events' },
    });
    await as(owner)
      .put(`/providers/${orgId}/activities/${id}/categories/primary`, { categoryId: category.id })
      .expect(200);
    await as(owner).post(`/providers/${orgId}/activities/${id}/submit`).expect(200);
    await as(owner).post(`/providers/${orgId}/activities/${id}/publish`).expect(200);
    return id;
  }

  const categoryId = async (): Promise<string> =>
    (await t.prisma.activityCategory.findUniqueOrThrow({ where: { code: 'events' } })).id;

  const bannerBody = (mediaId: string, target: object, extra: object = {}) => ({
    mediaId,
    ...target,
    localizations: [
      { locale: 'en', title: 'Sale', ctaLabel: 'Go' },
      { locale: 'ar-PS', title: 'تخفيض' },
    ],
    ...extra,
  });

  const storyBody = (mediaId: string, target: object, extra: object = {}) => ({
    ...target,
    localizations: [{ locale: 'en', title: 'Story' }],
    items: [{ mediaId, durationMs: 5000, status: 'Published' }],
    ...extra,
  });

  const hours = (h: number): string => new Date(Date.now() + h * 3_600_000).toISOString();
  const feed = async (kind: 'banners' | 'stories'): Promise<string[]> =>
    (await api().get(`${C}/${kind}`).expect(200)).body.items.map((i: { id: string }) => i.id);

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
    await t.prisma.activityCategory.updateMany({ data: { status: 'Active' } });
    const adminId = await createAccount(t, 'admin@example.com');
    const superId = await createAccount(t, 'super@example.com');
    const ownerId = await createAccount(t, 'owner@example.com');
    const staffId = await createAccount(t, 'staff@example.com');
    await t.prisma.platformRoleAssignment.createMany({
      data: [
        { userId: adminId, role: 'Admin' },
        { userId: superId, role: 'SuperAdmin' },
      ],
    });
    const org = await t.prisma.organization.create({
      data: {
        type: 'Business',
        name: 'Provider',
        status: 'Approved',
        memberships: {
          create: [
            { userId: ownerId, role: 'Owner', status: 'Active' },
            { userId: staffId, role: 'Staff', status: 'Active' },
          ],
        },
      },
    });
    orgId = org.id;
    admin = await signInWithMfa(t, 'admin@example.com');
    superAdmin = await signInWithMfa(t, 'super@example.com');
    owner = await signIn(t, 'owner@example.com');
    staff = await signIn(t, 'staff@example.com');
  });

  afterAll(async () => {
    await t.close();
  });

  describe('RBAC', () => {
    it('lets Admin and Super Admin manage promotions', async () => {
      await as(admin).get('/admin/banners').expect(200);
      await as(superAdmin).get('/admin/banners').expect(200);
      await as(admin).get('/admin/stories').expect(200);
      await as(superAdmin).get('/admin/media').expect(200);
    });

    it('refuses organization Owners, Staff, and anonymous callers on every route', async () => {
      const id = '6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b';
      const calls = [
        (token: string) => as(token).get('/admin/banners'),
        (token: string) => as(token).post('/admin/banners', {}),
        (token: string) => as(token).put('/admin/banners/order', { ids: [id] }),
        (token: string) => as(token).get(`/admin/banners/${id}`),
        (token: string) => as(token).post(`/admin/banners/${id}/publish`),
        (token: string) => as(token).get('/admin/stories'),
        (token: string) => as(token).post('/admin/stories', {}),
        (token: string) => as(token).put('/admin/stories/order', { ids: [id] }),
        (token: string) => as(token).post(`/admin/stories/${id}/publish`),
        (token: string) => as(token).post('/admin/media', platformImage()),
        (token: string) => as(token).get('/admin/media'),
      ];
      for (const call of calls) {
        expect((await call(owner)).status).toBe(403);
        expect((await call(staff)).status).toBe(403);
      }
      await api().get(`${A}/banners`).expect(401);
      expect(await t.prisma.mediaAsset.count()).toBe(0);
    });

    it('refuses an Admin session without MFA', async () => {
      const plainId = await createAccount(t, 'plain@example.com');
      await t.prisma.platformRoleAssignment.create({ data: { userId: plainId, role: 'Admin' } });
      const res = await as(await signIn(t, 'plain@example.com')).get('/admin/banners');
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('mfa_enrollment_required');
    });

    it('does not let promotions.manage reach organization stories or media', async () => {
      const activityId = await publishedActivity();
      const mediaId = await platformMedia();
      const body = storyBody(mediaId, { activityId });
      for (const token of [admin, superAdmin]) {
        expect((await as(token).get(`/providers/${orgId}/stories`)).status).toBe(404);
        expect((await as(token).post(`/providers/${orgId}/stories`, body)).status).toBe(404);
        expect((await as(token).post(`/providers/${orgId}/media`, platformImage())).status).toBe(
          404,
        );
      }
    });

    it('keeps provider story authoring Owner-only and ignores the admin routes', async () => {
      const activityId = await publishedActivity();
      const media = await as(owner)
        .post(`/providers/${orgId}/media`, {
          type: 'Image',
          storageKey: `organizations/${orgId}/a.jpg`,
          mimeType: 'image/jpeg',
          width: 10,
          height: 10,
        })
        .expect(201);
      const body = storyBody(media.body.id, { activityId });
      expect((await as(staff).post(`/providers/${orgId}/stories`, body)).status).toBe(403);
      const story = await as(owner).post(`/providers/${orgId}/stories`, body).expect(201);
      expect(
        (await as(staff).post(`/providers/${orgId}/stories/${story.body.id}/publish`)).status,
      ).toBe(403);
      await as(owner).post(`/providers/${orgId}/stories/${story.body.id}/publish`).expect(200);
    });

    it('does not give an Owner the platform-only reach of Admin on the same story id', async () => {
      const story = await as(admin)
        .post(
          '/admin/stories',
          storyBody(await platformMedia(), { categoryId: await categoryId() }),
        )
        .expect(201);
      expect((await as(owner).get(`/providers/${orgId}/stories/${story.body.id}`)).status).toBe(
        404,
      );
      expect(
        (await as(owner).put(`/providers/${orgId}/stories/${story.body.id}`, storyBody('x', {})))
          .status,
      ).toBe(400);
      expect(
        (await as(owner).post(`/providers/${orgId}/stories/${story.body.id}/publish`)).status,
      ).toBe(404);
    });
  });

  describe('platform media', () => {
    it('stores platform assets without an organization, audited, and lists only them', async () => {
      const id = await platformMedia();
      await as(owner)
        .post(`/providers/${orgId}/media`, {
          type: 'Image',
          storageKey: `organizations/${orgId}/mine.jpg`,
          mimeType: 'image/jpeg',
          width: 1,
          height: 1,
        })
        .expect(201);
      const list = await as(admin).get('/admin/media').expect(200);
      expect(list.body.items.map((i: { id: string }) => i.id)).toEqual([id]);
      expect(list.body.items[0].organizationId).toBeUndefined();
      const row = await t.prisma.mediaAsset.findUniqueOrThrow({ where: { id } });
      expect(row.organizationId).toBeNull();
      expect(await t.prisma.auditRecord.count({ where: { action: 'media.registered' } })).toBe(2);
      const mine = await as(owner).get(`/providers/${orgId}/media`).expect(200);
      expect(mine.body.items.map((i: { id: string }) => i.id)).not.toContain(id);
    });

    it.each([
      [
        'an organization key',
        (): object => ({ ...platformImage(), storageKey: `organizations/${orgId}/x.jpg` }),
      ],
      ['a traversal key', (): object => ({ ...platformImage(), storageKey: 'platform/../x.jpg' })],
      [
        'a key that is only the prefix',
        (): object => ({ ...platformImage(), storageKey: 'platform/' }),
      ],
      [
        'a mime type that does not match',
        (): object => ({ ...platformImage(), mimeType: 'video/mp4' }),
      ],
    ])('rejects %s', async (_name, body) => {
      const res = await as(admin).post('/admin/media', body());
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('invalid_media');
      expect(await t.prisma.mediaAsset.count()).toBe(0);
    });

    it('refuses a platform key on an organization and a duplicate platform key', async () => {
      const res = await as(owner).post(`/providers/${orgId}/media`, platformImage());
      expect(res.status).toBe(400);
      const body = platformImage('same');
      await as(admin).post('/admin/media', body).expect(201);
      expect((await as(admin).post('/admin/media', body)).body.code).toBe(
        'media_already_registered',
      );
    });
  });

  describe('banners', () => {
    it('creates, reads, updates, publishes and unpublishes, with audit', async () => {
      const activityId = await publishedActivity();
      const mediaId = await platformMedia();
      const created = await as(admin)
        .post('/admin/banners', bannerBody(mediaId, { activityId }))
        .expect(201);
      const id = created.body.id as string;
      expect(created.body).toMatchObject({ status: 'Draft', activityId, sortOrder: 0 });
      expect(created.body.media.id).toBe(mediaId);
      expect(await feed('banners')).toEqual([]);

      const updated = await as(superAdmin)
        .put(`/admin/banners/${id}`, bannerBody(mediaId, { categoryId: await categoryId() }))
        .expect(200);
      expect(updated.body.activityId).toBeUndefined();
      expect(updated.body.categoryId).toBe(await categoryId());
      expect((await as(admin).get(`/admin/banners/${id}`).expect(200)).body.id).toBe(id);

      expect((await as(admin).post(`/admin/banners/${id}/unpublish`)).status).toBe(409);
      await as(admin).post(`/admin/banners/${id}/publish`).expect(200);
      expect((await as(admin).post(`/admin/banners/${id}/publish`)).body.code).toBe(
        'invalid_state_transition',
      );
      expect(await feed('banners')).toEqual([id]);
      await as(admin).post(`/admin/banners/${id}/unpublish`).expect(200);
      expect(await feed('banners')).toEqual([]);
      await as(admin).post(`/admin/banners/${id}/publish`).expect(200);
      expect(await feed('banners')).toEqual([id]);

      const actions = (
        await t.prisma.auditRecord.findMany({
          where: { targetId: id },
          orderBy: { createdAt: 'asc' },
        })
      ).map((r) => r.action);
      expect(actions).toEqual([
        'banner.created',
        'banner.updated',
        'banner.published',
        'banner.unpublished',
        'banner.published',
      ]);
    });

    it('requires exactly one target, a platform asset and valid locales and windows', async () => {
      const activityId = await publishedActivity();
      const mediaId = await platformMedia();
      const category = await categoryId();
      const post = (body: object) => as(admin).post('/admin/banners', body);
      expect((await post(bannerBody(mediaId, {}))).body.code).toBe('validation_failed');
      expect((await post(bannerBody(mediaId, { activityId, categoryId: category }))).status).toBe(
        400,
      );
      expect((await post(bannerBody(mediaId, { categoryId: activityId }))).body.code).toBe(
        'unknown_category',
      );
      expect(
        (await post(bannerBody(mediaId, { activityId: '6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b' })))
          .status,
      ).toBe(404);
      const foreign = (
        await as(owner)
          .post(`/providers/${orgId}/media`, {
            type: 'Image',
            storageKey: `organizations/${orgId}/b.jpg`,
            mimeType: 'image/jpeg',
            width: 1,
            height: 1,
          })
          .expect(201)
      ).body.id;
      expect((await post(bannerBody(foreign, { activityId }))).body.code).toBe('unknown_media');
      expect(
        (
          await post(
            bannerBody(
              mediaId,
              { activityId },
              { localizations: [{ locale: 'xx-XX', title: 'x' }] },
            ),
          )
        ).body.code,
      ).toBe('unsupported_locale');
      expect(
        (await post(bannerBody(mediaId, { activityId }, { startsAt: hours(2), endsAt: hours(1) })))
          .body.code,
      ).toBe('invalid_schedule');
      expect((await post({ ...bannerBody(mediaId, { activityId }), extra: 1 })).status).toBe(400);
      expect(await t.prisma.banner.count()).toBe(0);
    });

    it('orders banners by sortOrder in the customer feed, and reorders in one transaction', async () => {
      const category = await categoryId();
      const ids: string[] = [];
      for (let n = 0; n < 3; n++) {
        const res = await as(admin)
          .post('/admin/banners', bannerBody(await platformMedia(), { categoryId: category }))
          .expect(201);
        await as(admin).post(`/admin/banners/${res.body.id}/publish`).expect(200);
        ids.push(res.body.id);
      }
      const [a, b, c] = ids as [string, string, string];
      await as(admin)
        .put('/admin/banners/order', { ids: [c, a, b] })
        .expect(204);
      expect(await feed('banners')).toEqual([c, a, b]);
      const stray = '6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b';
      expect((await as(admin).put('/admin/banners/order', { ids: [b, stray] })).status).toBe(404);
      expect(await feed('banners')).toEqual([c, a, b]);
      expect((await as(admin).put('/admin/banners/order', { ids: [a, a] })).status).toBe(400);
    });

    it('survives concurrent reorders of the same banners in opposite order', async () => {
      const category = await categoryId();
      const ids: string[] = [];
      for (let n = 0; n < 6; n++) {
        const res = await as(admin)
          .post('/admin/banners', bannerBody(await platformMedia(), { categoryId: category }))
          .expect(201);
        ids.push(res.body.id);
      }
      const reversed = [...ids].reverse();
      for (let round = 0; round < 5; round++) {
        const statuses = await Promise.all(
          Array.from({ length: 8 }, (_, n) =>
            as(admin)
              .put('/admin/banners/order', { ids: n % 2 === 0 ? ids : reversed })
              .then((res) => res.status),
          ),
        );
        expect(statuses).toEqual(Array(8).fill(204));
      }
      const orders = await t.prisma.banner.findMany({ select: { sortOrder: true } });
      expect(orders.map((row) => row.sortOrder).sort()).toEqual([0, 1, 2, 3, 4, 5]);
    });

    it('shows customers only banners inside their window with a reachable target', async () => {
      const category = await categoryId();
      const make = async (extra: object): Promise<string> => {
        const res = await as(admin)
          .post(
            '/admin/banners',
            bannerBody(await platformMedia(), { categoryId: category }, extra),
          )
          .expect(201);
        await as(admin).post(`/admin/banners/${res.body.id}/publish`).expect(200);
        return res.body.id as string;
      };
      const live = await make({});
      await make({ startsAt: hours(1) });
      await make({ endsAt: hours(-1), startsAt: hours(-2) });
      await as(admin)
        .post('/admin/banners', bannerBody(await platformMedia(), { categoryId: category }))
        .expect(201);
      expect(await feed('banners')).toEqual([live]);
      await t.prisma.activityCategory.update({
        where: { id: category },
        data: { status: 'Disabled' },
      });
      expect(await feed('banners')).toEqual([]);
    });

    it('allows one concurrent publish and rejects the rest', async () => {
      const created = await as(admin)
        .post(
          '/admin/banners',
          bannerBody(await platformMedia(), { categoryId: await categoryId() }),
        )
        .expect(201);
      const results = await Promise.all(
        [1, 2, 3].map(() => as(admin).post(`/admin/banners/${created.body.id}/publish`)),
      );
      expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    });
  });

  describe('platform stories', () => {
    it('creates a platform story for a category and shows it to customers', async () => {
      const mediaId = await platformMedia();
      const category = await categoryId();
      const created = await as(admin)
        .post('/admin/stories', storyBody(mediaId, { categoryId: category }))
        .expect(201);
      const id = created.body.id as string;
      expect(created.body.organizationId).toBeUndefined();
      expect(created.body).toMatchObject({ status: 'Draft', categoryId: category });
      expect(created.body.activityId).toBeUndefined();
      expect((await t.prisma.story.findUniqueOrThrow({ where: { id } })).organizationId).toBeNull();
      expect(await feed('stories')).toEqual([]);

      await as(admin).post(`/admin/stories/${id}/publish`).expect(200);
      expect(await feed('stories')).toEqual([id]);
      const detail = await api().get(`${C}/stories/${id}`).expect(200);
      expect(detail.body.items[0].media.storageKey).toMatch(/^platform\//);

      await as(admin).post(`/admin/stories/${id}/unpublish`).expect(200);
      expect(await feed('stories')).toEqual([]);
      const actions = (
        await t.prisma.auditRecord.findMany({
          where: { targetId: id },
          orderBy: { createdAt: 'asc' },
        })
      ).map((r) => r.action);
      expect(actions).toEqual(['story.created', 'story.published', 'story.unpublished']);
    });

    it('supports a category target, items, media and visibility windows', async () => {
      const category = await categoryId();
      const first = await platformMedia();
      const second = await platformMedia();
      const created = await as(admin)
        .post(
          '/admin/stories',
          storyBody(
            first,
            { categoryId: category },
            {
              items: [
                { mediaId: first, durationMs: 3000, status: 'Published' },
                { mediaId: second, durationMs: 4000, status: 'Published', startsAt: hours(1) },
                { mediaId: second, durationMs: 4000, status: 'Draft' },
              ],
            },
          ),
        )
        .expect(201);
      const id = created.body.id as string;
      expect(created.body.categoryId).toBe(category);
      expect(created.body.items.map((i: { position: number }) => i.position)).toEqual([0, 1, 2]);
      await as(admin).post(`/admin/stories/${id}/publish`).expect(200);
      const detail = await api().get(`${C}/stories/${id}`).expect(200);
      expect(detail.body.items).toHaveLength(1);
      expect(detail.body.target.type).toBe('Category');

      await as(admin)
        .put(`/admin/stories/${id}`, {
          localizations: [{ locale: 'en', title: 'Later' }],
          startsAt: hours(1),
          items: [{ mediaId: first, durationMs: 1000, status: 'Published' }],
        })
        .expect(200);
      expect(await feed('stories')).toEqual([]);
      expect((await as(admin).get(`/admin/stories/${id}`).expect(200)).body.categoryId).toBe(
        category,
      );
    });

    it('refuses a Published story without a Published item and organization media', async () => {
      const category = await categoryId();
      const mediaId = await platformMedia();
      const draft = await as(admin)
        .post(
          '/admin/stories',
          storyBody(
            mediaId,
            { categoryId: category },
            {
              items: [{ mediaId, durationMs: 1000, status: 'Draft' }],
            },
          ),
        )
        .expect(201);
      expect((await as(admin).post(`/admin/stories/${draft.body.id}/publish`)).body.code).toBe(
        'story_not_ready',
      );
      const orgMedia = (
        await as(owner)
          .post(`/providers/${orgId}/media`, {
            type: 'Image',
            storageKey: `organizations/${orgId}/c.jpg`,
            mimeType: 'image/jpeg',
            width: 1,
            height: 1,
          })
          .expect(201)
      ).body.id;
      const res = await as(admin).post(
        '/admin/stories',
        storyBody(orgMedia, { categoryId: category }),
      );
      expect(res.body.code).toBe('unknown_media');
      expect(await t.prisma.story.count()).toBe(1);
    });

    it('requires an existing category and refuses an activity target', async () => {
      const mediaId = await platformMedia();
      const post = (target: object) => as(admin).post('/admin/stories', storyBody(mediaId, target));
      expect((await post({})).body.code).toBe('validation_failed');
      expect(
        (await post({ activityId: await publishedActivity(), categoryId: await categoryId() }))
          .status,
      ).toBe(400);
      expect((await post({ categoryId: '6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b' })).body.code).toBe(
        'unknown_category',
      );
      expect(await t.prisma.story.count()).toBe(0);
    });

    it('isolates platform and organization stories in lists, reads, updates and ordering', async () => {
      const activityId = await publishedActivity();
      const orgMedia = (
        await as(owner)
          .post(`/providers/${orgId}/media`, {
            type: 'Image',
            storageKey: `organizations/${orgId}/d.jpg`,
            mimeType: 'image/jpeg',
            width: 1,
            height: 1,
          })
          .expect(201)
      ).body.id;
      const orgStory = (
        await as(owner)
          .post(`/providers/${orgId}/stories`, storyBody(orgMedia, { activityId }))
          .expect(201)
      ).body.id as string;
      const platformStory = (
        await as(admin)
          .post(
            '/admin/stories',
            storyBody(await platformMedia(), { categoryId: await categoryId() }),
          )
          .expect(201)
      ).body.id as string;

      const adminList = await as(admin).get('/admin/stories').expect(200);
      expect(adminList.body.items.map((i: { id: string }) => i.id)).toEqual([platformStory]);
      const ownerList = await as(owner).get(`/providers/${orgId}/stories`).expect(200);
      expect(ownerList.body.items.map((i: { id: string }) => i.id)).toEqual([orgStory]);

      expect((await as(admin).get(`/admin/stories/${orgStory}`)).status).toBe(404);
      expect((await as(admin).post(`/admin/stories/${orgStory}/publish`)).status).toBe(404);
      expect(
        (
          await as(admin).put(`/admin/stories/${orgStory}`, {
            localizations: [{ locale: 'en', title: 'x' }],
            items: [{ mediaId: orgMedia, durationMs: 1000, status: 'Published' }],
          })
        ).status,
      ).toBe(404);
      expect(
        (await as(admin).put('/admin/stories/order', { ids: [platformStory, orgStory] })).status,
      ).toBe(404);
      expect((await t.prisma.story.findUniqueOrThrow({ where: { id: orgStory } })).status).toBe(
        'Draft',
      );
    });

    it('reorders platform stories for the customer feed and allows one concurrent publish', async () => {
      const category = await categoryId();
      const ids: string[] = [];
      for (let n = 0; n < 2; n++) {
        const res = await as(admin)
          .post('/admin/stories', storyBody(await platformMedia(), { categoryId: category }))
          .expect(201);
        await as(admin).post(`/admin/stories/${res.body.id}/publish`).expect(200);
        ids.push(res.body.id);
      }
      const [a, b] = ids as [string, string];
      await as(admin)
        .put('/admin/stories/order', { ids: [b, a] })
        .expect(204);
      expect(await feed('stories')).toEqual([b, a]);

      const fresh = await as(admin)
        .post('/admin/stories', storyBody(await platformMedia(), { categoryId: category }))
        .expect(201);
      const results = await Promise.all(
        [1, 2, 3].map(() => as(admin).post(`/admin/stories/${fresh.body.id}/publish`)),
      );
      expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    });
  });
  describe('replace semantics and ownership integrity', () => {
    const createdBy = async (): Promise<string> => (await t.prisma.user.findFirstOrThrow()).id;
    const orgImage = async (organizationId: string) =>
      t.prisma.mediaAsset.create({
        data: {
          organizationId,
          type: 'Image',
          storageKey: `organizations/${organizationId}/o${++seq}.jpg`,
          mimeType: 'image/jpeg',
          width: 1,
          height: 1,
          createdById: await createdBy(),
        },
      });
    const otherOrg = async (): Promise<string> =>
      (await t.prisma.organization.create({ data: { type: 'Business', name: 'Other' } })).id;

    it('keeps sortOrder when a banner or story PUT omits it, and sets it when given', async () => {
      const mediaId = await platformMedia();
      const target = { categoryId: await categoryId() };
      const banner = (
        await as(admin).post('/admin/banners', bannerBody(mediaId, target, { sortOrder: 7 }))
      ).body.id as string;
      const put = await as(admin)
        .put(`/admin/banners/${banner}`, bannerBody(mediaId, target))
        .expect(200);
      expect(put.body.sortOrder).toBe(7);
      const set = await as(admin)
        .put(`/admin/banners/${banner}`, bannerBody(mediaId, target, { sortOrder: 2 }))
        .expect(200);
      expect(set.body.sortOrder).toBe(2);

      const story = (
        await as(admin)
          .post('/admin/stories', storyBody(mediaId, target, { sortOrder: 5 }))
          .expect(201)
      ).body.id as string;
      const kept = await as(admin)
        .put(`/admin/stories/${story}`, storyBody(mediaId, {}))
        .expect(200);
      expect(kept.body.sortOrder).toBe(5);
    });

    it('refuses organization media on a banner in the database', async () => {
      const media = await orgImage(orgId);
      await expect(
        t.prisma.banner.create({
          data: { mediaAssetId: media.id, categoryId: await categoryId() },
        }),
      ).rejects.toThrow();
      const platform = await platformMedia();
      const banner = await t.prisma.banner.create({
        data: { mediaAssetId: platform, categoryId: await categoryId() },
      });
      await expect(
        t.prisma.banner.update({ where: { id: banner.id }, data: { mediaAssetId: media.id } }),
      ).rejects.toThrow();
    });

    it('refuses story items with media of another owner in the database', async () => {
      const foreign = await otherOrg();
      const own = await orgImage(orgId);
      const foreignMedia = await orgImage(foreign);
      const platform = await platformMedia();
      const createdById = await createdBy();
      const orgStory = await t.prisma.story.create({
        data: {
          organizationId: orgId,
          activityId: await publishedActivity(),
          createdById,
          items: { create: [{ position: 0, mediaAssetId: own.id, durationMs: 1000 }] },
        },
      });
      const item = (mediaAssetId: string, storyId: string) => ({
        data: { storyId, position: 1, mediaAssetId, durationMs: 1000 },
      });
      await expect(t.prisma.storyItem.create(item(foreignMedia.id, orgStory.id))).rejects.toThrow();
      await expect(t.prisma.storyItem.create(item(platform, orgStory.id))).rejects.toThrow();
      const platformStory = await t.prisma.story.create({
        data: { categoryId: await categoryId(), createdById },
      });
      await expect(t.prisma.storyItem.create(item(own.id, platformStory.id))).rejects.toThrow();
      await expect(
        t.prisma.story.create({
          data: {
            organizationId: orgId,
            activityId: await publishedActivity(),
            createdById,
            items: { create: [{ position: 0, mediaAssetId: foreignMedia.id, durationMs: 1 }] },
          },
        }),
      ).rejects.toThrow();
    });

    it('refuses a story that targets an activity of another organization in the database', async () => {
      const foreign = await otherOrg();
      const activityId = await publishedActivity();
      const createdById = await createdBy();
      await expect(
        t.prisma.story.create({ data: { organizationId: foreign, activityId, createdById } }),
      ).rejects.toThrow();
      const story = await t.prisma.story.create({
        data: { organizationId: orgId, activityId, createdById },
      });
      await expect(
        t.prisma.story.update({ where: { id: story.id }, data: { organizationId: foreign } }),
      ).rejects.toThrow();
    });
  });
});

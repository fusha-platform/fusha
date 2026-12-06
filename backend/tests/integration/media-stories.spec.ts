import request from 'supertest';
import type { AuthTestApp } from './support';
import { createAccount, createAuthTestApp, resetIdentityTables, signIn } from './support';

describe('Catalog: media, gallery, stories and banners (integration)', () => {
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
  let seq = 0;

  async function organization(userId: string, staffId?: string): Promise<string> {
    const created = await t.prisma.organization.create({
      data: {
        type: 'Business',
        name: 'Provider',
        status: 'Approved',
        memberships: { create: { userId, role: 'Owner', status: 'Active' } },
      },
    });
    if (staffId) {
      await t.prisma.membership.create({
        data: { organizationId: created.id, userId: staffId, role: 'Staff', status: 'Active' },
      });
    }
    return created.id;
  }

  const image = (organizationId = orgId, name = `img${++seq}`) => ({
    type: 'Image',
    storageKey: `organizations/${organizationId}/${name}.jpg`,
    mimeType: 'image/jpeg',
    width: 800,
    height: 600,
  });
  const video = (organizationId = orgId, name = `vid${++seq}`) => ({
    type: 'Video',
    storageKey: `organizations/${organizationId}/${name}.mp4`,
    mimeType: 'video/mp4',
    durationMs: 15000,
    posterStorageKey: `organizations/${organizationId}/${name}-poster.jpg`,
  });

  async function register(body: object, organizationId = orgId, token = owner): Promise<string> {
    const res = await as(token).post(`/providers/${organizationId}/media`, body).expect(201);
    return res.body.id as string;
  }

  async function published(): Promise<string> {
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

  const storyBody = (activityId: string, mediaId: string, extra: object = {}) => ({
    activityId,
    localizations: [
      { locale: 'en', title: 'Story' },
      { locale: 'ar-PS', title: 'قصة' },
    ],
    items: [{ mediaId, durationMs: 5000, status: 'Published' }],
    ...extra,
  });

  const hours = (h: number): string => new Date(Date.now() + h * 3_600_000).toISOString();

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
    const ownerId = await createAccount(t, 'owner@example.com');
    const staffId = await createAccount(t, 'staff@example.com');
    const otherId = await createAccount(t, 'other@example.com');
    orgId = await organization(ownerId, staffId);
    otherOrgId = await organization(otherId);
    owner = await signIn(t, 'owner@example.com');
    staff = await signIn(t, 'staff@example.com');
    otherOwner = await signIn(t, 'other@example.com');
  });

  afterAll(async () => {
    await t.close();
  });

  describe('media registration', () => {
    it('registers images and videos, and lists only the own organization', async () => {
      const id = await register(image());
      await register(video());
      await register(image(otherOrgId), otherOrgId, otherOwner);
      const list = await as(owner).get(`/providers/${orgId}/media`).expect(200);
      expect(list.body.items).toHaveLength(2);
      expect(list.body.items.map((i: { id: string }) => i.id)).toContain(id);
      expect(await t.prisma.auditRecord.count({ where: { action: 'media.registered' } })).toBe(3);
    });

    it.each([
      [
        'a key outside the organization prefix',
        (): object => ({ ...image(), storageKey: `organizations/${otherOrgId}/x.jpg` }),
      ],
      [
        'a path traversal key',
        (): object => ({ ...image(), storageKey: `organizations/${orgId}/../x.jpg` }),
      ],
      [
        'an empty path segment',
        (): object => ({ ...image(), storageKey: `organizations/${orgId}//x.jpg` }),
      ],
      [
        'a key that is only the prefix',
        (): object => ({ ...image(), storageKey: `organizations/${orgId}/` }),
      ],
      [
        'a backslash key',
        (): object => ({ ...image(), storageKey: `organizations/${orgId}/a\\b.jpg` }),
      ],
      ['a mime type that does not match', (): object => ({ ...image(), mimeType: 'video/mp4' })],
      ['an image without dimensions', (): object => ({ ...image(), width: undefined })],
      ['a video without a duration', (): object => ({ ...video(), durationMs: undefined })],
      [
        'a poster on an image',
        (): object => ({ ...image(), posterStorageKey: `organizations/${orgId}/p.jpg` }),
      ],
      [
        'a poster of another organization',
        (): object => ({ ...video(), posterStorageKey: `organizations/${otherOrgId}/p.jpg` }),
      ],
    ])('rejects %s', async (_name, body) => {
      const res = await as(owner)
        .post(`/providers/${orgId}/media`, body())
        .expect((r) => {
          expect(r.status).toBeGreaterThanOrEqual(400);
          expect(r.status).toBeLessThan(500);
        });
      expect(res.body.code).toBeDefined();
      expect(await t.prisma.mediaAsset.count()).toBe(0);
    });

    it('refuses a duplicate storage key, also under concurrency', async () => {
      const body = image(orgId, 'same');
      const results = await Promise.all(
        [1, 2, 3].map(() => as(owner).post(`/providers/${orgId}/media`, body)),
      );
      expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
      expect(results.find((r) => r.status === 409)?.body.code).toBe('media_already_registered');
      expect(await t.prisma.mediaAsset.count()).toBe(1);
    });

    it('lets Staff read but not register, and hides other organizations', async () => {
      await as(staff).get(`/providers/${orgId}/media`).expect(200);
      await as(staff).post(`/providers/${orgId}/media`, image()).expect(403);
      const foreign = await as(otherOwner).post(`/providers/${orgId}/media`, image());
      expect([403, 404]).toContain(foreign.status);
      await api().get(`${M}/providers/${orgId}/media`).expect(401);
    });

    it('keeps storage keys under the owner prefix in the database', async () => {
      const base = { type: 'Image' as const, mimeType: 'image/jpeg', width: 10, height: 10 };
      const createdById = (await t.prisma.user.findFirstOrThrow()).id;
      const create = (data: object) =>
        t.prisma.mediaAsset.create({ data: { ...base, createdById, ...data } as never });
      await expect(
        create({ organizationId: null, storageKey: `organizations/${orgId}/x.jpg` }),
      ).rejects.toThrow();
      await expect(
        create({ organizationId: orgId, storageKey: 'platform/x.jpg' }),
      ).rejects.toThrow();
      await expect(
        create({
          organizationId: orgId,
          storageKey: `organizations/${orgId}/y.jpg`,
          posterStorageKey: `organizations/${orgId}/p.jpg`,
        }),
      ).rejects.toThrow();
    });

    it('keeps assets write-once in the database', async () => {
      const id = await register(image());
      await expect(
        t.prisma.mediaAsset.update({ where: { id }, data: { mimeType: 'image/png' } }),
      ).rejects.toThrow();
      await expect(t.prisma.mediaAsset.delete({ where: { id } })).rejects.toThrow();
    });
  });

  describe('activity gallery', () => {
    it('stores the order and a single image cover, and serves it to customers from the pinned version', async () => {
      const a = await register(image());
      const b = await register(video());
      const c = await register(image());
      const id = await (async () => {
        const created = await as(owner)
          .post(`/providers/${orgId}/activities`, {
            localizations: locales.map((locale) => ({ locale, title: `Hike ${locale}` })),
          })
          .expect(201);
        return created.body.id as string;
      })();
      const base = `/providers/${orgId}/activities/${id}`;
      const set = await as(owner)
        .put(`${base}/media`, {
          items: [{ mediaId: b }, { mediaId: c, isCover: true }, { mediaId: a }],
        })
        .expect(200);
      expect(set.body.media.map((m: { asset: { id: string } }) => m.asset.id)).toEqual([b, c, a]);
      expect(set.body.media.map((m: { isCover: boolean }) => m.isCover)).toEqual([
        false,
        true,
        false,
      ]);
      const version = set.body.versionNumber;
      const again = await as(owner)
        .put(`${base}/media`, {
          items: [{ mediaId: b }, { mediaId: c, isCover: true }, { mediaId: a }],
        })
        .expect(200);
      expect(again.body.versionNumber).toBe(version);

      const category = await t.prisma.activityCategory.findUniqueOrThrow({
        where: { code: 'events' },
      });
      await as(owner).put(`${base}/categories/primary`, { categoryId: category.id }).expect(200);
      await as(owner).post(`${base}/submit`).expect(200);
      await as(owner).post(`${base}/publish`).expect(200);

      const detail = await api().get(`${C}/activities/${id}`).expect(200);
      expect(detail.body.media.map((m: { id: string }) => m.id)).toEqual([b, c, a]);
      expect(detail.body.cover.id).toBe(c);
      const list = await api().get(`${C}/activities`).expect(200);
      expect(list.body.items[0].cover.id).toBe(c);
      expect(list.body.items[0].media).toBeUndefined();

      await as(owner)
        .put(`${base}/media`, { items: [{ mediaId: a }] })
        .expect(409);
      await as(owner).post(`${base}/unpublish`).expect(200);
      await as(owner)
        .put(`${base}/media`, { items: [{ mediaId: a, isCover: true }] })
        .expect(200);
      expect((await api().get(`${C}/activities`).expect(200)).body.items).toEqual([]);
      await as(owner).post(`${base}/publish`).expect(200);
      const repinned = await api().get(`${C}/activities/${id}`).expect(200);
      expect(repinned.body.media.map((m: { id: string }) => m.id)).toEqual([a]);
    });

    it('rejects two covers, a video cover, duplicates, foreign and unknown media, storing nothing', async () => {
      const a = await register(image());
      const b = await register(image());
      const v = await register(video());
      const foreign = await register(image(otherOrgId), otherOrgId, otherOwner);
      const created = await as(owner)
        .post(`/providers/${orgId}/activities`, {
          localizations: locales.map((locale) => ({ locale, title: `H ${locale}` })),
        })
        .expect(201);
      const path = `/providers/${orgId}/activities/${created.body.id}/media`;
      const bad = async (items: object[], status: number) => {
        const res = await as(owner).put(path, { items });
        expect(res.status).toBe(status);
      };
      await bad(
        [
          { mediaId: a, isCover: true },
          { mediaId: b, isCover: true },
        ],
        400,
      );
      await bad([{ mediaId: v, isCover: true }], 400);
      await bad([{ mediaId: a }, { mediaId: a }], 400);
      await bad([{ mediaId: foreign }], 400);
      await bad([{ mediaId: '00000000-0000-4000-8000-000000000000' }], 400);
      expect(await t.prisma.activityVersionMedia.count()).toBe(0);
    });

    it('enforces cover uniqueness and ordering in the database', async () => {
      const a = await register(image());
      const b = await register(image());
      const created = await as(owner)
        .post(`/providers/${orgId}/activities`, {
          localizations: locales.map((locale) => ({ locale, title: `H ${locale}` })),
        })
        .expect(201);
      const version = await t.prisma.activityVersion.findFirstOrThrow({
        where: { activityId: created.body.id },
      });
      await t.prisma.activityVersionMedia.create({
        data: { versionId: version.id, mediaAssetId: a, position: 0, isCover: true },
      });
      await expect(
        t.prisma.activityVersionMedia.create({
          data: { versionId: version.id, mediaAssetId: b, position: 1, isCover: true },
        }),
      ).rejects.toThrow();
      await expect(
        t.prisma.activityVersionMedia.create({
          data: { versionId: version.id, mediaAssetId: b, position: 0 },
        }),
      ).rejects.toThrow();
    });
  });

  describe('stories', () => {
    it('creates, publishes and shows a story to customers with ordered visible items only', async () => {
      const activity = await published();
      const m1 = await register(image());
      const m2 = await register(video());
      const m3 = await register(image());
      const created = await as(owner)
        .post(`/providers/${orgId}/stories`, {
          ...storyBody(activity, m1),
          items: [
            { mediaId: m1, durationMs: 5000, status: 'Published' },
            { mediaId: m2, durationMs: 8000, status: 'Draft' },
            { mediaId: m3, durationMs: 4000, status: 'Published' },
            {
              mediaId: m2,
              durationMs: 4000,
              status: 'Published',
              endsAt: hours(-1),
              startsAt: hours(-2),
            },
            { mediaId: m2, durationMs: 4000, status: 'Published', startsAt: hours(1) },
          ],
        })
        .expect(201);
      const id = created.body.id as string;
      expect(created.body.status).toBe('Draft');
      expect(created.body.items.map((i: { position: number }) => i.position)).toEqual([
        0, 1, 2, 3, 4,
      ]);
      expect((await api().get(`${C}/stories`).expect(200)).body.items).toEqual([]);
      await api().get(`${C}/stories/${id}`).expect(404);

      await as(owner).post(`/providers/${orgId}/stories/${id}/publish`).expect(200);
      const list = await api().get(`${C}/stories`).set('Accept-Language', 'ar-PS').expect(200);
      expect(list.body.items).toHaveLength(1);
      expect(list.body.items[0]).toMatchObject({
        id,
        title: 'قصة',
        target: { type: 'Activity', id: activity },
      });
      expect(list.body.items[0].items.map((i: { media: { id: string } }) => i.media.id)).toEqual([
        m1,
        m3,
      ]);
      const detail = await api().get(`${C}/stories/${id}`).expect(200);
      expect(detail.body.items).toHaveLength(2);
    });

    it('rejects publishing without a published item, and editing a published story into that state', async () => {
      const activity = await published();
      const m = await register(image());
      const draftOnly = await as(owner)
        .post(`/providers/${orgId}/stories`, {
          ...storyBody(activity, m),
          items: [{ mediaId: m, durationMs: 5000, status: 'Draft' }],
        })
        .expect(201);
      const res = await as(owner).post(`/providers/${orgId}/stories/${draftOnly.body.id}/publish`);
      expect([res.status, res.body.code]).toEqual([409, 'story_not_ready']);

      const ok = await as(owner)
        .post(`/providers/${orgId}/stories`, storyBody(activity, m))
        .expect(201);
      await as(owner).post(`/providers/${orgId}/stories/${ok.body.id}/publish`).expect(200);
      const edit = await as(owner).put(`/providers/${orgId}/stories/${ok.body.id}`, {
        localizations: [{ locale: 'en', title: 'Story' }],
        items: [{ mediaId: m, durationMs: 5000, status: 'Draft' }],
      });
      expect([edit.status, edit.body.code]).toEqual([409, 'story_not_ready']);
      const kept = await as(owner).get(`/providers/${orgId}/stories/${ok.body.id}`).expect(200);
      expect(kept.body.items[0].status).toBe('Published');
    });

    it('hides stories outside their window, with unpublished or suspended targets, or unpublished', async () => {
      const activity = await published();
      const m = await register(image());
      const make = async (extra: object = {}): Promise<string> => {
        const res = await as(owner)
          .post(`/providers/${orgId}/stories`, storyBody(activity, m, extra))
          .expect(201);
        await as(owner).post(`/providers/${orgId}/stories/${res.body.id}/publish`).expect(200);
        return res.body.id as string;
      };
      const live = await make();
      const future = await make({ startsAt: hours(2) });
      const expired = await make({ startsAt: hours(-3), endsAt: hours(-1) });
      const ids = async (): Promise<string[]> =>
        (await api().get(`${C}/stories`).expect(200)).body.items.map((i: { id: string }) => i.id);
      expect(await ids()).toEqual(expect.arrayContaining([live]));
      expect(await ids()).not.toContain(future);
      expect(await ids()).not.toContain(expired);
      await api().get(`${C}/stories/${future}`).expect(404);
      await api().get(`${C}/stories/${expired}`).expect(404);

      await as(owner).post(`/providers/${orgId}/stories/${live}/unpublish`).expect(200);
      expect(await ids()).toEqual([]);
      await as(owner).post(`/providers/${orgId}/stories/${live}/publish`).expect(200);
      expect(await ids()).toEqual([live]);
      await as(owner).post(`/providers/${orgId}/activities/${activity}/unpublish`).expect(200);
      expect(await ids()).toEqual([]);
      await api().get(`${C}/stories/${live}`).expect(404);
      await as(owner).post(`/providers/${orgId}/activities/${activity}/publish`).expect(200);
      expect(await ids()).toEqual([live]);
      await t.prisma.organization.update({ where: { id: orgId }, data: { status: 'Suspended' } });
      expect(await ids()).toEqual([]);
    });

    it('orders by sortOrder then id, pages with a cursor, and links neighbours', async () => {
      const activity = await published();
      const m = await register(image());
      const created: string[] = [];
      for (const sortOrder of [3, 1, 2]) {
        const res = await as(owner)
          .post(`/providers/${orgId}/stories`, storyBody(activity, m, { sortOrder }))
          .expect(201);
        await as(owner).post(`/providers/${orgId}/stories/${res.body.id}/publish`).expect(200);
        created.push(res.body.id as string);
      }
      const [s3, s1, s2] = created as [string, string, string];
      const first = await api().get(`${C}/stories?limit=2`).expect(200);
      expect(first.body.items.map((i: { id: string }) => i.id)).toEqual([s1, s2]);
      const second = await api()
        .get(`${C}/stories?limit=2&cursor=${first.body.nextCursor}`)
        .expect(200);
      expect(second.body.items.map((i: { id: string }) => i.id)).toEqual([s3]);
      expect(second.body.nextCursor).toBeNull();
      const middle = await api().get(`${C}/stories/${s2}`).expect(200);
      expect([middle.body.previousStoryId, middle.body.nextStoryId]).toEqual([s1, s3]);
      await api().get(`${C}/stories?cursor=garbage`).expect(400);
    });

    it('scopes stories to the organization and its own activities and media', async () => {
      const activity = await published();
      const m = await register(image());
      const foreignMedia = await register(image(otherOrgId), otherOrgId, otherOwner);
      const story = await as(owner)
        .post(`/providers/${orgId}/stories`, storyBody(activity, m))
        .expect(201);
      expect(
        (await as(owner).post(`/providers/${orgId}/stories`, storyBody(activity, foreignMedia)))
          .status,
      ).toBe(400);
      expect(
        (
          await as(otherOwner).post(
            `/providers/${otherOrgId}/stories`,
            storyBody(activity, foreignMedia),
          )
        ).status,
      ).toBe(404);
      expect([403, 404]).toContain(
        (await as(otherOwner).get(`/providers/${orgId}/stories/${story.body.id}`)).status,
      );
      expect(
        (await as(otherOwner).get(`/providers/${otherOrgId}/stories/${story.body.id}`)).status,
      ).toBe(404);
      expect(
        (await as(otherOwner).post(`/providers/${otherOrgId}/stories/${story.body.id}/publish`))
          .status,
      ).toBe(404);
      expect(
        (await as(staff).post(`/providers/${orgId}/stories`, storyBody(activity, m))).status,
      ).toBe(403);
      await as(staff).get(`/providers/${orgId}/stories`).expect(200);
    });

    it('allows one concurrent publish and rejects the rest', async () => {
      const activity = await published();
      const m = await register(image());
      const story = await as(owner)
        .post(`/providers/${orgId}/stories`, storyBody(activity, m))
        .expect(201);
      const results = await Promise.all(
        [1, 2, 3].map(() => as(owner).post(`/providers/${orgId}/stories/${story.body.id}/publish`)),
      );
      expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
      expect(await t.prisma.auditRecord.count({ where: { action: 'story.published' } })).toBe(1);
    });

    it('enforces the target and window rules in the database', async () => {
      const activity = await published();
      const category = await t.prisma.activityCategory.findUniqueOrThrow({
        where: { code: 'events' },
      });
      const createdById = (await t.prisma.user.findFirstOrThrow()).id;
      await expect(
        t.prisma.story.create({
          data: {
            organizationId: orgId,
            activityId: activity,
            categoryId: category.id,
            createdById,
          },
        }),
      ).rejects.toThrow();
      await expect(
        t.prisma.story.create({ data: { organizationId: orgId, createdById } }),
      ).rejects.toThrow();
      await expect(
        t.prisma.story.create({ data: { activityId: activity, createdById } }),
      ).rejects.toThrow();
      await expect(
        t.prisma.story.create({
          data: {
            organizationId: orgId,
            activityId: activity,
            createdById,
            startsAt: new Date(),
            endsAt: new Date(Date.now() - 1000),
          },
        }),
      ).rejects.toThrow();
    });
  });

  describe('banners (seeded directly; authoring is covered in promotions.spec.ts)', () => {
    async function banner(data: Record<string, unknown>) {
      const asset = await t.prisma.mediaAsset.create({
        data: {
          type: 'Image',
          storageKey: `platform/banner-${++seq}.jpg`,
          mimeType: 'image/jpeg',
          width: 1200,
          height: 400,
          createdById: (await t.prisma.user.findFirstOrThrow()).id,
        },
      });
      return t.prisma.banner.create({
        data: {
          mediaAssetId: asset.id,
          status: 'Published',
          localizations: { create: [{ locale: 'en', title: 'Sale', ctaLabel: 'Go' }] },
          ...data,
        },
      });
    }
    const ids = async (): Promise<string[]> =>
      (await api().get(`${C}/banners`).expect(200)).body.items.map((i: { id: string }) => i.id);

    it('shows only published banners inside their window with a reachable target', async () => {
      const activity = await published();
      const category = await t.prisma.activityCategory.findUniqueOrThrow({
        where: { code: 'events' },
      });
      const toActivity = await banner({ activityId: activity, sortOrder: 2 });
      const toCategory = await banner({ categoryId: category.id, sortOrder: 1 });
      await banner({ categoryId: category.id, status: 'Draft' });
      await banner({ categoryId: category.id, status: 'Unpublished' });
      await banner({ categoryId: category.id, startsAt: new Date(Date.now() + 3_600_000) });
      await banner({ categoryId: category.id, endsAt: new Date(Date.now() - 3_600_000) });
      expect(await ids()).toEqual([toCategory.id, toActivity.id]);
      const res = await api().get(`${C}/banners`).expect(200);
      expect(res.body.items[0]).toMatchObject({
        title: 'Sale',
        ctaLabel: 'Go',
        target: { type: 'Category', code: 'events' },
      });

      await as(owner).post(`/providers/${orgId}/activities/${activity}/unpublish`).expect(200);
      expect(await ids()).toEqual([toCategory.id]);
      await t.prisma.activityCategory.update({
        where: { id: category.id },
        data: { status: 'Disabled' },
      });
      expect(await ids()).toEqual([]);
      await t.prisma.activityCategory.update({
        where: { id: category.id },
        data: { status: 'Active' },
      });
    });

    it('rejects a banner with two targets or none, and an inverted window', async () => {
      const activity = await published();
      const category = await t.prisma.activityCategory.findUniqueOrThrow({
        where: { code: 'events' },
      });
      await expect(banner({ activityId: activity, categoryId: category.id })).rejects.toThrow();
      await expect(banner({})).rejects.toThrow();
      await expect(
        banner({
          categoryId: category.id,
          startsAt: new Date(),
          endsAt: new Date(Date.now() - 1000),
        }),
      ).rejects.toThrow();
    });
  });
});

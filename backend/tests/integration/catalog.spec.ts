import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { AuthTestApp } from './support';
import { createAccount, createAuthTestApp, resetIdentityTables, signIn } from './support';

type Localization = { locale: string; title: string; description?: string };

/**
 * Catalog: provider-owned activity drafts, their localized content, version history and
 * publication readiness against PostgreSQL (contract: management/paths/activities.yaml).
 * Organizations are seeded directly; their approval flow is covered by providers.spec.ts.
 */
describe('Catalog: localized, categorized activity drafts and versions (integration)', () => {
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

  /** The four approved locales, in code order (the order responses use). */
  const INITIAL = ['ar-JO', 'ar-PS', 'ar-SA', 'en'];
  const content = (locale: string, title = `عنوان ${locale}`): Localization => ({
    locale,
    title,
    description: `وصف ${locale}`,
  });

  let orgId: string;
  let otherOrgId: string;
  let owner: string;
  let ownerId: string;
  let staff: string;
  let otherOwner: string;

  /** An approved organization with an Active membership for each listed user. */
  async function organization(
    members: { userId: string; role: 'Owner' | 'Staff' }[],
    type: 'Business' | 'Organizer' = 'Business',
  ): Promise<string> {
    const created = await t.prisma.organization.create({
      data: {
        type,
        name: `${type} ${members[0]?.userId.slice(0, 8)}`,
        memberships: { create: members.map((m) => ({ ...m, status: 'Active' as const })) },
      },
    });
    return created.id;
  }

  const activities = (organizationId: string, suffix = ''): string =>
    `/providers/${organizationId}/activities${suffix}`;
  const localization = (id: string, locale: string, organizationId = orgId): string =>
    activities(organizationId, `/${id}/localizations/${locale}`);
  const readiness = (id: string, organizationId = orgId): string =>
    activities(organizationId, `/${id}/publication-readiness`);

  /** The id of a seeded (or test-added) category. */
  async function categoryId(code: string): Promise<string> {
    return (await t.prisma.activityCategory.findUniqueOrThrow({ where: { code } })).id;
  }

  async function createDraft(localizations: Localization[] = [content('en')]): Promise<string> {
    const response = await as(owner).post(activities(orgId), { localizations }).expect(201);
    return response.body.id as string;
  }

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  beforeEach(async () => {
    await resetIdentityTables(t.prisma);
    ownerId = await createAccount(t, 'owner@example.com');
    const staffId = await createAccount(t, 'staff@example.com');
    const otherOwnerId = await createAccount(t, 'other@example.com');
    orgId = await organization([
      { userId: ownerId, role: 'Owner' },
      { userId: staffId, role: 'Staff' },
    ]);
    otherOrgId = await organization([{ userId: otherOwnerId, role: 'Owner' }], 'Organizer');
    owner = await signIn(t, 'owner@example.com');
    staff = await signIn(t, 'staff@example.com');
    otherOwner = await signIn(t, 'other@example.com');
  });

  afterAll(async () => {
    await t.close();
  });

  it('creates a draft complete in all four initial locales, not ready until it has a Primary Category', async () => {
    const localizations = ['en', 'ar-SA', 'ar-PS', 'ar-JO'].map((l) => content(l));
    const created = await as(owner).post(activities(orgId), { localizations }).expect(201);
    expect(created.body).toEqual({
      id: expect.any(String),
      organizationId: orgId,
      status: 'Draft',
      versionNumber: 1,
      localizations: INITIAL.map((l) => content(l)),
      secondaryCategories: [],
      media: [],
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    const id = created.body.id as string;

    const list = await as(owner).get(activities(orgId)).expect(200);
    expect(list.body).toEqual({ items: [created.body], nextCursor: null });
    const read = await as(owner)
      .get(activities(orgId, `/${id}`))
      .expect(200);
    expect(read.body).toEqual(created.body);
    const ready = await as(owner).get(readiness(id)).expect(200);
    expect(ready.body).toEqual({
      activityId: id,
      versionNumber: 1,
      ready: false,
      requiredLocales: INITIAL,
      missingLocales: [],
      hasValidPrimaryCategory: false,
    });

    expect(await t.prisma.activityLocalization.count()).toBe(4);
    const audit = await t.prisma.auditRecord.findMany({ where: { targetId: id } });
    expect(audit).toEqual([
      expect.objectContaining({
        action: 'activity.created',
        actorId: ownerId,
        targetType: 'activity',
        metadata: { organizationId: orgId, locales: ['en', 'ar-SA', 'ar-PS', 'ar-JO'] },
      }),
    ]);
  });

  it('saves incomplete drafts and reports the missing required locales until all are present', async () => {
    const id = await createDraft([content('en')]);
    const first = await as(owner).get(readiness(id)).expect(200);
    expect(first.body).toMatchObject({
      ready: false,
      versionNumber: 1,
      requiredLocales: INITIAL,
      missingLocales: ['ar-JO', 'ar-PS', 'ar-SA'],
    });

    const expected = [['ar-JO', 'ar-SA'], ['ar-SA'], []];
    for (const [index, locale] of ['ar-PS', 'ar-JO', 'ar-SA'].entries()) {
      await as(owner)
        .put(localization(id, locale), { title: `عنوان ${locale}` })
        .expect(200);
      const check = await as(staff).get(readiness(id)).expect(200);
      expect(check.body).toMatchObject({
        versionNumber: index + 2,
        missingLocales: expected[index],
        ready: false,
      });
    }
    await as(owner)
      .put(activities(orgId, `/${id}/categories/primary`), {
        categoryId: await categoryId('workshops'),
      })
      .expect(200);
    const ready = await as(staff).get(readiness(id)).expect(200);
    expect(ready.body).toMatchObject({
      ready: true,
      missingLocales: [],
      hasValidPrimaryCategory: true,
    });
  });

  it('updates one locale without touching the others and keeps every version intact', async () => {
    const id = await createDraft([content('en', 'Sunrise hike'), content('ar-PS', 'شروق')]);

    const v2 = await as(owner)
      .put(localization(id, 'ar-PS'), { title: 'شروق الشمس في وادي القلط' })
      .expect(200);
    expect(v2.body).toMatchObject({
      versionNumber: 2,
      localizations: [
        { locale: 'ar-PS', title: 'شروق الشمس في وادي القلط' },
        content('en', 'Sunrise hike'),
      ],
    });
    expect(v2.body.localizations[0]).not.toHaveProperty('description');

    const v3 = await as(owner)
      .put(localization(id, 'en'), { title: 'Sunrise hike in Wadi Qelt' })
      .expect(200);
    expect(v3.body.localizations).toEqual([
      { locale: 'ar-PS', title: 'شروق الشمس في وادي القلط' },
      { locale: 'en', title: 'Sunrise hike in Wadi Qelt' },
    ]);

    // Repeating the same edit is idempotent: no version, no audit record.
    const repeat = await as(owner)
      .put(localization(id, 'en'), { title: 'Sunrise hike in Wadi Qelt' })
      .expect(200);
    expect(repeat.body).toEqual(v3.body);

    const history = await as(staff)
      .get(activities(orgId, `/${id}/versions`))
      .expect(200);
    expect(history.body.nextCursor).toBeNull();
    expect(
      history.body.items.map((v: { versionNumber: number; localizations: Localization[] }) => [
        v.versionNumber,
        v.localizations,
      ]),
    ).toEqual([
      [3, v3.body.localizations],
      [2, v2.body.localizations],
      [1, [content('ar-PS', 'شروق'), content('en', 'Sunrise hike')]],
    ]);
    expect(history.body.items[2]).toMatchObject({ activityId: id, createdById: ownerId });

    expect(await t.prisma.activityVersion.count({ where: { activityId: id } })).toBe(3);
    expect(await t.prisma.activityLocalization.count()).toBe(6);
    const audit = (
      await t.prisma.auditRecord.findMany({
        where: { targetId: id },
        orderBy: { createdAt: 'asc' },
      })
    ).map((r) => [r.action, r.newState, (r.metadata as { locale?: string }).locale]);
    expect(audit).toEqual([
      ['activity.created', { status: 'Draft', versionNumber: 1 }, undefined],
      ['activity.updated', { versionNumber: 2 }, 'ar-PS'],
      ['activity.updated', { versionNumber: 3 }, 'en'],
    ]);
  });

  it('refuses UPDATE and DELETE of stored versions and localized content in the database', async () => {
    const id = await createDraft();
    for (const statement of [
      t.prisma.$executeRaw`UPDATE activity_localizations SET title = 'Rewritten'`,
      t.prisma.$executeRaw`DELETE FROM activity_localizations`,
      t.prisma.$executeRaw`UPDATE activity_versions SET created_by_id = ${ownerId}::uuid`,
      t.prisma.$executeRaw`DELETE FROM activity_versions WHERE activity_id = ${id}::uuid`,
    ]) {
      await expect(statement).rejects.toThrow(/append-only/);
    }
    await expect(t.prisma.activityLocalization.findFirstOrThrow()).resolves.toMatchObject(
      content('en'),
    );
  });

  it('serializes concurrent edits of different locales so that none is lost', async () => {
    const id = await createDraft([content('en')]);
    const edits = INITIAL.map((locale) => ({ locale, title: `Concurrent ${locale}` }));
    const results = await Promise.all(
      edits.map(({ locale, title }) => as(owner).put(localization(id, locale), { title })),
    );
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200]);

    const latest = await as(owner)
      .get(activities(orgId, `/${id}`))
      .expect(200);
    expect(latest.body).toMatchObject({ versionNumber: 5, localizations: edits });
    const versions = await t.prisma.activityVersion.findMany({
      where: { activityId: id },
      include: { localizations: true },
      orderBy: { versionNumber: 'asc' },
    });
    expect(versions.map((v) => v.versionNumber)).toEqual([1, 2, 3, 4, 5]);
    // Each version builds on the one before it: no locale ever disappears from the next version.
    versions.slice(1).forEach((version, index) => {
      const previous = versions[index]!.localizations.map((l) => l.locale);
      expect(version.localizations.map((l) => l.locale)).toEqual(expect.arrayContaining(previous));
    });
    await expect(as(owner).get(readiness(id))).resolves.toMatchObject({
      body: { missingLocales: [], versionNumber: 5 },
    });
  });

  it('accepts new languages and dialects added to the locale registry, and requires them once marked', async () => {
    const id = await createDraft(INITIAL.map((l) => content(l)));
    const before = await as(owner).put(localization(id, 'he'), { title: 'זריחה' });
    expect(before.status).toBe(400);
    expect(before.body.code).toBe('unsupported_locale');

    try {
      await t.prisma.catalogLocale.createMany({
        data: [{ code: 'he' }, { code: 'ar-EG', requiredForPublication: false }],
      });
      // Optional locales can be written, without affecting readiness.
      const he = await as(owner).put(localization(id, 'he'), { title: 'זריחה' }).expect(200);
      expect(he.body.localizations.map((l: Localization) => l.locale)).toEqual([...INITIAL, 'he']);
      const other = await createDraft([content('en'), { locale: 'ar-EG', title: 'شروق' }]);
      await expect(as(owner).get(readiness(id))).resolves.toMatchObject({
        body: { missingLocales: [], requiredLocales: INITIAL },
      });

      // Requiring a locale is a registry change only; readiness follows immediately.
      await t.prisma.catalogLocale.update({
        where: { code: 'ar-EG' },
        data: { requiredForPublication: true },
      });
      const now = await as(owner).get(readiness(id)).expect(200);
      expect(now.body).toMatchObject({
        ready: false,
        requiredLocales: ['ar-EG', ...INITIAL],
        missingLocales: ['ar-EG'],
      });
      const otherReadiness = await as(owner).get(readiness(other)).expect(200);
      expect(otherReadiness.body.missingLocales).toEqual(['ar-JO', 'ar-PS', 'ar-SA']);
    } finally {
      await resetIdentityTables(t.prisma);
      await t.prisma.catalogLocale.deleteMany({ where: { code: { in: ['he', 'ar-EG'] } } });
    }
  });

  it('validates localized input and never accepts client-supplied ownership or state', async () => {
    const id = await createDraft();
    const invalid = [
      {},
      { localizations: [] },
      { localizations: 'en' },
      { localizations: [content('en'), content('en', 'Twice')] },
      { localizations: [{ locale: 'en' }] },
      { localizations: [{ locale: 'en', title: '' }] },
      { localizations: [{ locale: 'en', title: 'x'.repeat(201) }] },
      { localizations: [{ locale: 'en', title: 'Ok', description: 'x'.repeat(2001) }] },
      { localizations: [{ locale: 'not a locale!', title: 'Ok' }] },
      { localizations: [{ title: 'Ok' }] },
    ];
    for (const body of invalid) {
      const response = await as(owner).post(activities(orgId), body);
      expect([response.status, response.body.code]).toEqual([400, 'validation_failed']);
    }
    const missingTitle = await as(owner).post(activities(orgId), {
      localizations: [{ locale: 'en' }],
    });
    expect(missingTitle.body.errors).toContainEqual({
      field: 'localizations.0.title',
      code: 'isString',
    });

    for (const locale of ['fr', 'ar', 'ar-ps', 'AR-PS', 'ar-EG']) {
      const created = await as(owner).post(activities(orgId), {
        localizations: [content('en'), { locale, title: 'Ok' }],
      });
      const updated = await as(owner).put(localization(id, locale), { title: 'Ok' });
      for (const response of [created, updated]) {
        expect([response.status, response.body.code]).toEqual([400, 'unsupported_locale']);
      }
    }

    for (const body of [
      { localizations: [content('en')], organizationId: otherOrgId },
      { localizations: [content('en')], status: 'Published' },
      { localizations: [{ ...content('en'), versionNumber: 9 }] },
    ]) {
      const response = await as(owner).post(activities(orgId), body);
      expect([response.status, response.body.code]).toEqual([400, 'unknown_field']);
    }
    for (const body of [
      { title: 'Ok', locale: 'en' },
      { title: 'Ok', organizationId: otherOrgId },
    ]) {
      const response = await as(owner).put(localization(id, 'en'), body);
      expect([response.status, response.body.code]).toEqual([400, 'unknown_field']);
    }
    const emptyUpdate = await as(owner).put(localization(id, 'en'), {});
    expect([emptyUpdate.status, emptyUpdate.body.code]).toEqual([400, 'validation_failed']);

    const malformed = await as(owner).get(activities(orgId, '/not-a-uuid'));
    expect(malformed.status).toBe(400);
    for (const path of [activities(orgId), activities(orgId, `/${id}/versions`)]) {
      const badCursor = await as(owner).get(`${path}?cursor=abc`);
      expect([badCursor.status, badCursor.body.code]).toEqual([400, 'invalid_cursor']);
    }
    expect(await t.prisma.activity.count()).toBe(1);
    expect(await t.prisma.activityVersion.count()).toBe(1);
    expect(await t.prisma.activityLocalization.count()).toBe(1);
  });

  it('lets Staff read activities, history and readiness but not create or edit them', async () => {
    const id = await createDraft();
    await as(staff).get(activities(orgId)).expect(200);
    await as(staff)
      .get(activities(orgId, `/${id}`))
      .expect(200);
    await as(staff)
      .get(activities(orgId, `/${id}/versions`))
      .expect(200);
    await as(staff).get(readiness(id)).expect(200);
    for (const response of [
      await as(staff).post(activities(orgId), { localizations: [content('ar-PS')] }),
      await as(staff).put(localization(id, 'ar-PS'), { title: 'Staff edit' }),
    ]) {
      expect([response.status, response.body.code]).toEqual([403, 'forbidden']);
    }
    expect(await t.prisma.activityVersion.count()).toBe(1);
  });

  it('hides other organizations and their activities (ownership isolation)', async () => {
    const id = await createDraft();
    const foreign = await as(otherOwner)
      .post(activities(otherOrgId), { localizations: [content('ar-PS', 'مخيم صحراوي')] })
      .expect(201);
    const foreignId = foreign.body.id as string;

    // Not a member of the organization in the path: every operation answers 404.
    for (const response of [
      await as(otherOwner).get(activities(orgId)),
      await as(otherOwner).post(activities(orgId), { localizations: [content('en')] }),
      await as(otherOwner).get(activities(orgId, `/${id}`)),
      await as(otherOwner).put(localization(id, 'en'), { title: 'Hijack' }),
      await as(otherOwner).get(activities(orgId, `/${id}/versions`)),
      await as(otherOwner).get(readiness(id)),
    ]) {
      expect([response.status, response.body.code]).toEqual([404, 'not_found']);
    }
    // Resource-ID substitution: another organization's activity through my own organization.
    for (const response of [
      await as(owner).get(activities(orgId, `/${foreignId}`)),
      await as(owner).put(localization(foreignId, 'ar-PS'), { title: 'Hijack' }),
      await as(owner).get(activities(orgId, `/${foreignId}/versions`)),
      await as(owner).get(readiness(foreignId)),
    ]) {
      expect([response.status, response.body.code]).toEqual([404, 'not_found']);
    }
    const mine = await as(owner).get(activities(orgId)).expect(200);
    expect(mine.body.items.map((a: { id: string }) => a.id)).toEqual([id]);
    const untouched = await as(otherOwner)
      .get(activities(otherOrgId, `/${foreignId}`))
      .expect(200);
    expect(untouched.body).toMatchObject({
      versionNumber: 1,
      localizations: [content('ar-PS', 'مخيم صحراوي')],
    });
  });

  it('pages activities and versions newest first', async () => {
    for (const title of ['One', 'Two', 'Three']) await createDraft([content('en', title)]);
    const first = await as(owner)
      .get(`${activities(orgId)}?limit=2`)
      .expect(200);
    expect(
      first.body.items.map((a: { localizations: Localization[] }) => a.localizations[0]?.title),
    ).toEqual(['Three', 'Two']);
    const second = await as(owner)
      .get(`${activities(orgId)}?limit=2&cursor=${first.body.nextCursor}`)
      .expect(200);
    expect(second.body).toMatchObject({
      items: [{ localizations: [{ title: 'One' }] }],
      nextCursor: null,
    });

    const id = second.body.items[0].id as string;
    for (const locale of ['ar-PS', 'ar-JO']) {
      await as(owner)
        .put(localization(id, locale), { title: `عنوان ${locale}` })
        .expect(200);
    }
    const page1 = await as(owner)
      .get(activities(orgId, `/${id}/versions?limit=2`))
      .expect(200);
    expect(page1.body.items.map((v: { versionNumber: number }) => v.versionNumber)).toEqual([3, 2]);
    const page2 = await as(owner)
      .get(activities(orgId, `/${id}/versions?limit=2&cursor=${page1.body.nextCursor}`))
      .expect(200);
    expect(page2.body).toMatchObject({
      items: [{ versionNumber: 1, localizations: [{ locale: 'en', title: 'One' }] }],
      nextCursor: null,
    });
  });

  it('keeps activities readable but not editable while the organization is suspended', async () => {
    const id = await createDraft();
    await t.prisma.organization.update({ where: { id: orgId }, data: { status: 'Suspended' } });
    await as(owner).get(activities(orgId)).expect(200);
    await as(owner)
      .get(activities(orgId, `/${id}/versions`))
      .expect(200);
    await as(owner).get(readiness(id)).expect(200);
    for (const response of [
      await as(owner).post(activities(orgId), { localizations: [content('en')] }),
      await as(owner).put(localization(id, 'ar-PS'), { title: 'Edit' }),
    ]) {
      expect([response.status, response.body.code]).toEqual([403, 'forbidden']);
    }
  });

  it('refuses members whose membership is no longer Active', async () => {
    await t.prisma.membership.updateMany({
      where: { organizationId: orgId, role: 'Staff' },
      data: { status: 'Suspended' },
    });
    const response = await as(staff).get(activities(orgId));
    expect([response.status, response.body.code]).toEqual([404, 'not_found']);
  });

  describe('categories', () => {
    type Category = {
      id: string;
      code: string;
      name: string;
      nameLocale: string | null;
      status: string;
    };
    const catalog = (organizationId = orgId): string =>
      `/providers/${organizationId}/activity-categories`;
    const primaryOf = (id: string): string => activities(orgId, `/${id}/categories/primary`);
    const secondaryOf = (id: string, category: string): string =>
      activities(orgId, `/${id}/categories/secondary/${category}`);
    const del = (token: string, path: string) =>
      api().delete(`${M}${path}`).set('Authorization', `Bearer ${token}`);
    const setStatus = (id: string, status: 'Active' | 'Disabled') =>
      t.prisma.activityCategory.update({ where: { id }, data: { status } });
    const SEEDED = [
      'events',
      'experiences',
      'family',
      'restaurants',
      'sports',
      'venues',
      'workshops',
    ];

    afterEach(async () => {
      await t.prisma.activityCategory.updateMany({
        where: { code: { in: SEEDED } },
        data: { status: 'Active' },
      });
    });

    describe('names', () => {
      it('serves the customer category list anonymously, localized, without Disabled ones', async () => {
        const list = async (
          language: string,
        ): Promise<{ id: string; code: string; name: string }[]> =>
          (
            await api()
              .get('/api/v1/customer/activity-categories')
              .set('Accept-Language', language)
              .expect(200)
          ).body.items;
        const sports = await categoryId('sports');
        await setStatus(sports, 'Disabled');
        const english = await list('en');
        const arabic = await list('ar-PS');
        expect(english.map((c) => c.code)).not.toContain('sports');
        expect(english.find((c) => c.code === 'events')).toEqual({
          id: expect.any(String),
          code: 'events',
          name: 'Events',
        });
        expect(arabic.find((c) => c.code === 'events')?.name).not.toBe('Events');
        expect(Object.keys(arabic[0] ?? {}).sort()).toEqual(['code', 'id', 'name']);
      });

      const listIn = async (acceptLanguage?: string): Promise<Category[]> => {
        const call = api().get(`${M}${catalog()}`).set('Authorization', `Bearer ${staff}`);
        if (acceptLanguage !== undefined) call.set('Accept-Language', acceptLanguage);
        return (await call.expect(200)).body.items as Category[];
      };

      it('names the seven initial categories in each of the four locales', async () => {
        const english = await listIn('en');
        expect(english.map((c) => [c.code, c.name, c.nameLocale, c.status])).toEqual([
          ['events', 'Events', 'en', 'Active'],
          ['experiences', 'Experiences', 'en', 'Active'],
          ['family', 'Family', 'en', 'Active'],
          ['restaurants', 'Restaurants', 'en', 'Active'],
          ['sports', 'Sports', 'en', 'Active'],
          ['venues', 'Venues', 'en', 'Active'],
          ['workshops', 'Workshops', 'en', 'Active'],
        ]);
        for (const locale of ['ar-PS', 'ar-JO', 'ar-SA']) {
          const items = await listIn(locale);
          expect(items).toHaveLength(7);
          expect(items.every((c) => c.nameLocale === locale)).toBe(true);
          expect(items.find((c) => c.code === 'events')?.name).toBe('فعاليات');
        }
      });

      it('follows the preference order and falls back to en, then to the code', async () => {
        const preferred = await listIn('fr, ar-jo;q=0.9, en;q=0.1');
        expect(preferred.every((c) => c.nameLocale === 'ar-JO')).toBe(true);
        for (const header of [undefined, '', 'fr', '*', 'ar']) {
          const items = await listIn(header);
          expect(items.every((c) => c.nameLocale === 'en')).toBe(true);
        }

        const added = await t.prisma.activityCategory.create({
          data: {
            code: 'wellness',
            translations: { create: [{ locale: 'ar-PS', name: 'عافية' }] },
          },
        });
        try {
          const wellness = async (header: string) =>
            (await listIn(header)).find((c) => c.code === 'wellness');
          expect(await wellness('ar-PS')).toMatchObject({ name: 'عافية', nameLocale: 'ar-PS' });
          // No ar-SA and no en name: the code, never another dialect's name.
          expect(await wellness('ar-SA')).toMatchObject({ name: 'wellness', nameLocale: null });
          await t.prisma.activityCategoryTranslation.create({
            data: { categoryId: added.id, locale: 'en', name: 'Wellness' },
          });
          expect(await wellness('ar-SA')).toMatchObject({ name: 'Wellness', nameLocale: 'en' });
        } finally {
          await t.prisma.activityCategory.delete({ where: { id: added.id } });
        }
      });

      it('names a new locale as soon as its rows exist, without schema or code changes', async () => {
        try {
          await t.prisma.catalogLocale.create({ data: { code: 'he' } });
          await t.prisma.activityCategoryTranslation.create({
            data: { categoryId: await categoryId('events'), locale: 'he', name: 'אירועים' },
          });
          const items = await listIn('he');
          expect(items.find((c) => c.code === 'events')).toMatchObject({
            name: 'אירועים',
            nameLocale: 'he',
          });
          expect(items.find((c) => c.code === 'sports')).toMatchObject({ nameLocale: 'en' });
        } finally {
          await t.prisma.activityCategoryTranslation.deleteMany({ where: { locale: 'he' } });
          await t.prisma.catalogLocale.deleteMany({ where: { code: 'he' } });
        }
      });

      it('names assigned categories in activities and history the same way', async () => {
        const id = await createDraft();
        await as(owner)
          .put(primaryOf(id), { categoryId: await categoryId('sports') })
          .expect(200);
        const read = await api()
          .get(`${M}${activities(orgId, `/${id}`)}`)
          .set('Authorization', `Bearer ${owner}`)
          .set('Accept-Language', 'ar-SA')
          .expect(200);
        expect(read.body.primaryCategory).toMatchObject({
          code: 'sports',
          name: 'رياضة',
          nameLocale: 'ar-SA',
        });
        const history = await api()
          .get(`${M}${activities(orgId, `/${id}/versions`)}`)
          .set('Authorization', `Bearer ${owner}`)
          .set('Accept-Language', 'en')
          .expect(200);
        expect(history.body.items[0].primaryCategory).toMatchObject({
          name: 'Sports',
          nameLocale: 'en',
        });
      });
    });

    it('sets, replaces and removes categories one assignment at a time, keeping every locale', async () => {
      const id = await createDraft([content('en'), content('ar-PS')]);
      const experiences = await categoryId('experiences');
      const sports = await categoryId('sports');
      const family = await categoryId('family');

      await as(owner).put(primaryOf(id), { categoryId: experiences }).expect(200);
      await as(owner).put(secondaryOf(id, sports), {}).expect(200);
      const v4 = await as(owner).put(secondaryOf(id, family), {}).expect(200);
      expect(v4.body).toMatchObject({
        versionNumber: 4,
        localizations: [content('ar-PS'), content('en')],
        primaryCategory: { id: experiences, code: 'experiences', status: 'Active' },
        secondaryCategories: [{ id: family }, { id: sports }],
      });
      // Repeating an assignment stores nothing.
      expect((await as(owner).put(primaryOf(id), { categoryId: experiences })).body).toEqual(
        v4.body,
      );
      expect((await as(owner).put(secondaryOf(id, sports), {})).body).toEqual(v4.body);

      // A locale edit keeps the categories; replacing the Primary keeps the Secondary ones.
      const v5 = await as(owner).put(localization(id, 'en'), { title: 'Sunrise' }).expect(200);
      expect(v5.body.secondaryCategories).toEqual(v4.body.secondaryCategories);
      const v6 = await as(owner)
        .put(primaryOf(id), { categoryId: await categoryId('venues') })
        .expect(200);
      expect(v6.body).toMatchObject({
        primaryCategory: { code: 'venues' },
        secondaryCategories: v4.body.secondaryCategories,
        localizations: v5.body.localizations,
      });

      // Removal is explicit; removing what is not assigned stores nothing.
      await del(owner, secondaryOf(id, sports)).expect(200);
      const v8 = await del(owner, primaryOf(id)).expect(200);
      expect(v8.body).not.toHaveProperty('primaryCategory');
      expect(v8.body.secondaryCategories).toEqual([expect.objectContaining({ id: family })]);
      expect((await del(owner, primaryOf(id)).expect(200)).body).toEqual(v8.body);
      expect((await del(owner, secondaryOf(id, sports)).expect(200)).body).toEqual(v8.body);

      type Version = { versionNumber: number; primaryCategory?: Category };
      const history = await as(staff)
        .get(activities(orgId, `/${id}/versions`))
        .expect(200);
      expect(
        history.body.items.map((v: Version) => [v.versionNumber, v.primaryCategory?.code ?? null]),
      ).toEqual([
        [8, null],
        [7, 'venues'],
        [6, 'venues'],
        [5, 'experiences'],
        [4, 'experiences'],
        [3, 'experiences'],
        [2, 'experiences'],
        [1, null],
      ]);
      const audit = await t.prisma.auditRecord.findMany({
        where: { targetId: id, action: 'activity.updated' },
      });
      expect(audit).toHaveLength(7);
      expect(audit.map((r) => r.metadata)).toContainEqual({
        organizationId: orgId,
        categoryChange: { kind: 'addSecondary', categoryId: family },
      });
    });

    it('refuses a category in the other role, unknown categories and malformed ids, storing nothing', async () => {
      const id = await createDraft();
      const events = await categoryId('events');
      const family = await categoryId('family');
      await as(owner).put(primaryOf(id), { categoryId: events }).expect(200);
      await as(owner).put(secondaryOf(id, family), {}).expect(200);

      const cases: [request.Test, number, string][] = [
        [as(owner).put(secondaryOf(id, events), {}), 409, 'duplicate_category'],
        [as(owner).put(primaryOf(id), { categoryId: family }), 409, 'duplicate_category'],
        [as(owner).put(primaryOf(id), { categoryId: randomUUID() }), 400, 'unknown_category'],
        [as(owner).put(secondaryOf(id, randomUUID()), {}), 400, 'unknown_category'],
        [as(owner).put(primaryOf(id), { categoryId: 'events' }), 400, 'validation_failed'],
        [as(owner).put(primaryOf(id), {}), 400, 'validation_failed'],
        [as(owner).put(primaryOf(id), { categoryId: events, role: 'x' }), 400, 'unknown_field'],
      ];
      for (const [pending, status, code] of cases) {
        const response = await pending;
        expect([response.status, response.body.code]).toEqual([status, code]);
      }
      expect((await as(owner).put(secondaryOf(id, 'not-a-uuid'), {})).status).toBe(400);
      expect(await t.prisma.activityVersion.count()).toBe(3);
    });

    describe('disabled categories', () => {
      it('rejects adding a disabled category in either role', async () => {
        const id = await createDraft();
        const family = await categoryId('family');
        await setStatus(family, 'Disabled');
        for (const pending of [
          as(owner).put(primaryOf(id), { categoryId: family }),
          as(owner).put(secondaryOf(id, family), {}),
        ]) {
          const response = await pending;
          expect([response.status, response.body.code]).toEqual([409, 'category_disabled']);
        }
        const listed = await as(owner).get(catalog()).expect(200);
        expect(listed.body.items.map((c: Category) => c.code)).not.toContain('family');
        expect(await t.prisma.activityVersionCategory.count()).toBe(0);
      });

      it('keeps existing assignments through unrelated category and locale edits', async () => {
        const id = await createDraft([content('en')]);
        const events = await categoryId('events');
        const family = await categoryId('family');
        await as(owner).put(primaryOf(id), { categoryId: events }).expect(200);
        await as(owner).put(secondaryOf(id, family), {}).expect(200);
        await setStatus(events, 'Disabled');
        await setStatus(family, 'Disabled');

        const kept = {
          primaryCategory: { id: events, status: 'Disabled' },
          secondaryCategories: [{ id: family, status: 'Disabled' }],
        };
        const afterLocale = await as(owner)
          .put(localization(id, 'ar-PS'), { title: 'شروق' })
          .expect(200);
        expect(afterLocale.body).toMatchObject({ versionNumber: 4, ...kept });
        const afterCategory = await as(owner)
          .put(secondaryOf(id, await categoryId('sports')), {})
          .expect(200);
        expect(afterCategory.body).toMatchObject({
          versionNumber: 5,
          primaryCategory: kept.primaryCategory,
          secondaryCategories: [
            { id: family, status: 'Disabled' },
            { code: 'sports', status: 'Active' },
          ],
        });
        // Re-stating an existing disabled assignment is allowed and stores nothing.
        const restated = await as(owner).put(primaryOf(id), { categoryId: events }).expect(200);
        expect(restated.body.versionNumber).toBe(5);
        expect(
          (await as(owner).put(secondaryOf(id, family), {}).expect(200)).body.versionNumber,
        ).toBe(5);
        // The disabled Primary Category still blocks publication readiness.
        expect((await as(owner).get(readiness(id)).expect(200)).body).toMatchObject({
          hasValidPrimaryCategory: false,
          ready: false,
        });
      });

      it('removes disabled assignments explicitly and never re-adds them', async () => {
        const id = await createDraft();
        const events = await categoryId('events');
        const family = await categoryId('family');
        await as(owner).put(primaryOf(id), { categoryId: events }).expect(200);
        await as(owner).put(secondaryOf(id, family), {}).expect(200);
        await setStatus(events, 'Disabled');
        await setStatus(family, 'Disabled');

        const noSecondary = await del(owner, secondaryOf(id, family)).expect(200);
        expect(noSecondary.body.secondaryCategories).toEqual([]);
        const noPrimary = await del(owner, primaryOf(id)).expect(200);
        expect(noPrimary.body).not.toHaveProperty('primaryCategory');

        for (const pending of [
          as(owner).put(secondaryOf(id, family), {}),
          as(owner).put(primaryOf(id), { categoryId: family }),
          as(owner).put(primaryOf(id), { categoryId: events }),
        ]) {
          const response = await pending;
          expect([response.status, response.body.code]).toEqual([409, 'category_disabled']);
        }
        // History still shows the removed assignments.
        const history = await as(owner)
          .get(activities(orgId, `/${id}/versions`))
          .expect(200);
        expect(history.body.items[2]).toMatchObject({
          versionNumber: 3,
          primaryCategory: { id: events, status: 'Disabled' },
          secondaryCategories: [{ id: family, status: 'Disabled' }],
        });
      });

      it('makes a disabled Primary Category invalid for readiness until it is replaced', async () => {
        const id = await createDraft(INITIAL.map((l) => content(l)));
        const events = await categoryId('events');
        const venues = await categoryId('venues');
        const check = async () => (await as(owner).get(readiness(id)).expect(200)).body;

        await as(owner).put(secondaryOf(id, venues), {}).expect(200);
        expect(await check()).toMatchObject({ ready: false, hasValidPrimaryCategory: false });
        await as(owner).put(primaryOf(id), { categoryId: events }).expect(200);
        expect(await check()).toMatchObject({ ready: true, hasValidPrimaryCategory: true });

        await setStatus(events, 'Disabled');
        expect(await check()).toMatchObject({ ready: false, hasValidPrimaryCategory: false });
        await as(owner)
          .put(primaryOf(id), { categoryId: await categoryId('experiences') })
          .expect(200);
        expect(await check()).toMatchObject({ ready: true });
        // A disabled Secondary Category never blocks readiness.
        await setStatus(venues, 'Disabled');
        expect(await check()).toMatchObject({ ready: true });
      });
    });

    it('accepts categories added later, as data, without schema changes', async () => {
      try {
        const added = await t.prisma.activityCategory.create({ data: { code: 'wellness' } });
        const listed = await as(staff).get(catalog()).expect(200);
        expect(listed.body.items.map((c: Category) => c.code)).toContain('wellness');
        const id = await createDraft(INITIAL.map((l) => content(l)));
        const assigned = await as(owner).put(primaryOf(id), { categoryId: added.id }).expect(200);
        expect(assigned.body.primaryCategory).toEqual({
          id: added.id,
          code: 'wellness',
          name: 'wellness',
          nameLocale: null,
          status: 'Active',
        });
        expect((await as(owner).get(readiness(id)).expect(200)).body.ready).toBe(true);
      } finally {
        await resetIdentityTables(t.prisma);
        await t.prisma.activityCategory.deleteMany({ where: { code: 'wellness' } });
      }
    });

    it('enforces category integrity in the database', async () => {
      const id = await createDraft();
      const events = await categoryId('events');
      const family = await categoryId('family');
      const sports = await categoryId('sports');
      await as(owner).put(primaryOf(id), { categoryId: events }).expect(200);
      await as(owner).put(secondaryOf(id, family), {}).expect(200);
      const version = await t.prisma.activityVersion.findFirstOrThrow({
        where: { activityId: id, versionNumber: 3 },
      });
      // A second Primary, or the Primary repeated as Secondary, is refused even outside the API.
      for (const data of [
        { versionId: version.id, categoryId: sports, role: 'Primary' as const },
        { versionId: version.id, categoryId: events, role: 'Secondary' as const },
      ]) {
        await expect(t.prisma.activityVersionCategory.create({ data })).rejects.toMatchObject({
          code: 'P2002',
        });
      }
      for (const statement of [
        t.prisma.$executeRaw`UPDATE activity_version_categories SET role = 'Secondary'`,
        t.prisma.$executeRaw`DELETE FROM activity_version_categories`,
      ]) {
        await expect(statement).rejects.toThrow(/append-only/);
      }
      // An assigned category cannot be deleted, only disabled.
      await expect(t.prisma.activityCategory.delete({ where: { id: family } })).rejects.toThrow(
        /violates RESTRICT setting of foreign key/,
      );
    });

    it('serializes concurrent category and locale edits so that none is lost', async () => {
      const id = await createDraft([content('en')]);
      const events = await categoryId('events');
      const sports = await categoryId('sports');
      const results = await Promise.all([
        as(owner).put(primaryOf(id), { categoryId: events }),
        as(owner).put(secondaryOf(id, sports), {}),
        as(owner).put(localization(id, 'ar-PS'), { title: 'شروق' }),
        as(owner).put(localization(id, 'en'), { title: 'Sunrise' }),
      ]);
      expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200]);
      const latest = await as(owner)
        .get(activities(orgId, `/${id}`))
        .expect(200);
      expect(latest.body).toMatchObject({
        versionNumber: 5,
        primaryCategory: { id: events },
        secondaryCategories: [{ id: sports }],
        localizations: [
          { locale: 'ar-PS', title: 'شروق' },
          { locale: 'en', title: 'Sunrise' },
        ],
      });
    });

    it('lets Staff read categories but not assign them, and isolates organizations', async () => {
      const id = await createDraft();
      const events = await categoryId('events');
      for (const pending of [
        as(staff).put(primaryOf(id), { categoryId: events }),
        as(staff).put(secondaryOf(id, events), {}),
        del(staff, primaryOf(id)),
        del(staff, secondaryOf(id, events)),
      ]) {
        const response = await pending;
        expect([response.status, response.body.code]).toEqual([403, 'forbidden']);
      }

      for (const pending of [
        as(otherOwner).get(catalog()),
        as(otherOwner).put(primaryOf(id), { categoryId: events }),
        as(otherOwner).put(secondaryOf(id, events), {}),
        del(otherOwner, primaryOf(id)),
        del(otherOwner, secondaryOf(id, events)),
      ]) {
        const response = await pending;
        expect([response.status, response.body.code]).toEqual([404, 'not_found']);
      }
      const foreign = await as(otherOwner)
        .post(activities(otherOrgId), { localizations: [content('en')] })
        .expect(201);
      const foreignId = foreign.body.id as string;
      for (const pending of [
        as(owner).put(primaryOf(foreignId), { categoryId: events }),
        as(owner).put(secondaryOf(foreignId, events), {}),
        del(owner, primaryOf(foreignId)),
      ]) {
        const response = await pending;
        expect([response.status, response.body.code]).toEqual([404, 'not_found']);
      }

      await t.prisma.organization.update({ where: { id: orgId }, data: { status: 'Suspended' } });
      await as(owner).get(catalog()).expect(200);
      const suspended = await as(owner).put(primaryOf(id), { categoryId: events });
      expect([suspended.status, suspended.body.code]).toEqual([403, 'forbidden']);
      expect(await t.prisma.activityVersionCategory.count()).toBe(0);
    });
  });
});

import type {
  CategoryAssignment,
  Localization,
} from '../../packages/modules/catalog/domain/activity-rules';
import {
  addSecondaryCategory,
  evaluateReadiness,
  localizedName,
  missingLocales,
  removeCategory,
  resolveLocalization,
  setPrimaryCategory,
  transition,
  withLocalization,
} from '../../packages/modules/catalog/domain/activity-rules';
import { parseAcceptLanguage } from '../../packages/shared/src/http/accept-language';
import {
  hasOrganizationPermission,
  permissionAllowedForStatus,
} from '../../packages/modules/providers/domain/provider-rules';

const INITIAL = ['ar-PS', 'ar-JO', 'ar-SA', 'en'];
const entry = (locale: string, title = `Title ${locale}`, description: string | null = null) => ({
  locale,
  title,
  description,
});

describe('localized activity content', () => {
  const current: Localization[] = [entry('ar-PS', 'شروق'), entry('en', 'Sunrise', 'Dawn walk')];

  it('replaces one locale and keeps every other locale exactly as it was', () => {
    const next = withLocalization(current, 'ar-PS', { title: 'شروق الشمس' });
    expect(next).toHaveLength(2);
    expect(next).toEqual(
      expect.arrayContaining([entry('ar-PS', 'شروق الشمس'), entry('en', 'Sunrise', 'Dawn walk')]),
    );
    expect(current).toEqual([entry('ar-PS', 'شروق'), entry('en', 'Sunrise', 'Dawn walk')]);
  });

  it('adds a locale the version did not have yet', () => {
    const next = withLocalization(current, 'ar-JO', { title: 'شروق', description: 'وصف' });
    expect(next?.map((e) => e.locale).sort()).toEqual(['ar-JO', 'ar-PS', 'en']);
    expect(next).toContainEqual(entry('ar-JO', 'شروق', 'وصف'));
  });

  it('returns null for identical content, so a repeated edit adds no version', () => {
    expect(withLocalization(current, 'ar-PS', { title: 'شروق' })).toBeNull();
    expect(
      withLocalization(current, 'en', { title: 'Sunrise', description: 'Dawn walk' }),
    ).toBeNull();
  });

  it('treats a removed description as a change', () => {
    expect(withLocalization(current, 'en', { title: 'Sunrise' })).toContainEqual(
      entry('en', 'Sunrise'),
    );
  });
});

describe('publication readiness', () => {
  it('needs every one of the four initial locales', () => {
    expect(
      missingLocales(
        INITIAL,
        INITIAL.map((l) => entry(l)),
      ),
    ).toEqual([]);
    expect(missingLocales(INITIAL, [])).toEqual(INITIAL);
    for (const locale of INITIAL) {
      const others = INITIAL.filter((l) => l !== locale).map((l) => entry(l));
      expect(missingLocales(INITIAL, others)).toEqual([locale]);
    }
  });

  it('follows the required set it is given, so future languages and dialects need no code change', () => {
    const complete = INITIAL.map((l) => entry(l));
    expect(missingLocales([...INITIAL, 'he', 'ar-EG'], complete)).toEqual(['he', 'ar-EG']);
    expect(missingLocales(['en'], [entry('en')])).toEqual([]);
    // Content in locales that are not required never counts against readiness.
    expect(missingLocales(['en'], [entry('en'), entry('he')])).toEqual([]);
  });
});

describe('activity permissions', () => {
  it('lets Owners read and manage activities, and Staff only read them', () => {
    expect(hasOrganizationPermission('Owner', 'activities.read')).toBe(true);
    expect(hasOrganizationPermission('Owner', 'activities.manage')).toBe(true);
    expect(hasOrganizationPermission('Staff', 'activities.read')).toBe(true);
    expect(hasOrganizationPermission('Staff', 'activities.manage')).toBe(false);
  });

  it('keeps activities readable but not editable while the organization is suspended', () => {
    expect(permissionAllowedForStatus('Suspended', 'activities.read')).toBe(true);
    expect(permissionAllowedForStatus('Suspended', 'activities.manage')).toBe(false);
    expect(permissionAllowedForStatus('Approved', 'activities.manage')).toBe(true);
  });
});

describe('activity categories', () => {
  const P = 'primary-id';
  const S1 = 'secondary-1';
  const S2 = 'secondary-2';
  const active = (id: string) => ({ id, status: 'Active' as const });
  const disabled = (id: string) => ({ id, status: 'Disabled' as const });
  const current: CategoryAssignment[] = [
    { categoryId: P, role: 'Primary' },
    { categoryId: S1, role: 'Secondary' },
  ];
  const otherRole = expect.objectContaining({ code: 'duplicate_category' });
  const disabledError = expect.objectContaining({ code: 'category_disabled' });

  it('sets or replaces the Primary Category and keeps every Secondary one', () => {
    expect(setPrimaryCategory([], active(P))).toEqual([{ categoryId: P, role: 'Primary' }]);
    expect(setPrimaryCategory(current, active(S2))).toEqual([
      { categoryId: S1, role: 'Secondary' },
      { categoryId: S2, role: 'Primary' },
    ]);
    expect(setPrimaryCategory(current, active(P))).toBeNull();
  });

  it('adds Secondary Categories once, never the Primary one', () => {
    expect(addSecondaryCategory(current, active(S2))).toEqual([
      ...current,
      { categoryId: S2, role: 'Secondary' },
    ]);
    expect(addSecondaryCategory(current, active(S1))).toBeNull();
    expect(() => addSecondaryCategory(current, active(P))).toThrow(otherRole);
    expect(() => setPrimaryCategory(current, active(S1))).toThrow(otherRole);
  });

  it('never newly assigns a disabled category', () => {
    expect(() => setPrimaryCategory([], disabled(P))).toThrow(disabledError);
    expect(() => setPrimaryCategory(current, disabled(S2))).toThrow(disabledError);
    expect(() => addSecondaryCategory(current, disabled(S2))).toThrow(disabledError);
  });

  it('keeps existing assignments to categories disabled since: re-stating them changes nothing', () => {
    // `current` was assigned while Active; both categories are Disabled now.
    expect(setPrimaryCategory(current, disabled(P))).toBeNull();
    expect(addSecondaryCategory(current, disabled(S1))).toBeNull();
    // Unrelated edits carry them forward.
    expect(addSecondaryCategory(current, active(S2))).toContainEqual({
      categoryId: S1,
      role: 'Secondary',
    });
  });

  it('removes an assignment explicitly, whatever its status, and only that one', () => {
    expect(removeCategory(current, { role: 'Primary' })).toEqual([
      { categoryId: S1, role: 'Secondary' },
    ]);
    expect(removeCategory(current, { role: 'Secondary', categoryId: S1 })).toEqual([
      { categoryId: P, role: 'Primary' },
    ]);
    expect(removeCategory(current, { role: 'Secondary', categoryId: P })).toBeNull();
    expect(removeCategory(current, { role: 'Secondary', categoryId: S2 })).toBeNull();
    expect(removeCategory([], { role: 'Primary' })).toBeNull();
    // Once removed, a disabled category cannot come back.
    const removed = removeCategory(current, { role: 'Secondary', categoryId: S1 })!;
    expect(() => addSecondaryCategory(removed, disabled(S1))).toThrow(disabledError);
  });

  it('is ready only with every required locale and one Active Primary Category', () => {
    const complete = INITIAL.map((l) => entry(l));
    const primary = (status: 'Active' | 'Disabled') => ({ role: 'Primary' as const, status });
    const secondary = (status: 'Active' | 'Disabled') => ({ role: 'Secondary' as const, status });

    expect(evaluateReadiness(INITIAL, complete, [primary('Active')])).toEqual({
      missingLocales: [],
      hasValidPrimaryCategory: true,
      ready: true,
    });
    expect(evaluateReadiness(INITIAL, complete, [])).toMatchObject({
      hasValidPrimaryCategory: false,
      ready: false,
    });
    expect(evaluateReadiness(INITIAL, complete, [secondary('Active')]).ready).toBe(false);
    expect(evaluateReadiness(INITIAL, complete, [primary('Disabled')]).ready).toBe(false);
    // Secondary categories never block readiness, even disabled ones.
    expect(
      evaluateReadiness(INITIAL, complete, [primary('Active'), secondary('Disabled')]).ready,
    ).toBe(true);
    expect(evaluateReadiness(INITIAL, [entry('en')], [primary('Active')])).toEqual({
      missingLocales: ['ar-PS', 'ar-JO', 'ar-SA'],
      hasValidPrimaryCategory: true,
      ready: false,
    });
  });
});

describe('category names', () => {
  const names = [
    { locale: 'en', name: 'Events' },
    { locale: 'ar-PS', name: 'فعاليات (PS)' },
    { locale: 'ar-JO', name: 'فعاليات (JO)' },
    { locale: 'ar-SA', name: 'فعاليات (SA)' },
  ];

  it('uses the requested locale for each of the four initial locales', () => {
    for (const { locale, name } of names) {
      expect(localizedName('events', names, [locale])).toEqual({ name, nameLocale: locale });
    }
  });

  it('follows the preference order, matching tags case-insensitively', () => {
    expect(localizedName('events', names, ['fr', 'AR-jo', 'en'])).toEqual({
      name: 'فعاليات (JO)',
      nameLocale: 'ar-JO',
    });
  });

  it('falls back to en, never to another dialect, then to the code', () => {
    const englishOnly = [{ locale: 'en', name: 'Events' }];
    expect(localizedName('events', englishOnly, ['ar-SA'])).toEqual({
      name: 'Events',
      nameLocale: 'en',
    });
    const palestinianOnly = [{ locale: 'ar-PS', name: 'فعاليات' }];
    expect(localizedName('events', palestinianOnly, ['ar-JO'])).toEqual({
      name: 'events',
      nameLocale: null,
    });
    expect(localizedName('events', [], [])).toEqual({ name: 'events', nameLocale: null });
    expect(localizedName('events', names, [])).toEqual({ name: 'Events', nameLocale: 'en' });
  });
});

describe('Accept-Language', () => {
  it('orders tags by quality, then header order, and drops wildcards, q=0 and malformed ones', () => {
    expect(parseAcceptLanguage('ar-JO, en;q=0.5, ar-PS;q=0.8')).toEqual(['ar-JO', 'ar-PS', 'en']);
    expect(parseAcceptLanguage('en;q=0.7, ar-SA;q=0.7')).toEqual(['en', 'ar-SA']);
    expect(parseAcceptLanguage('*, fr;q=0, de;q=abc, not a tag, he;q=1.5, ar-PS')).toEqual([
      'ar-PS',
    ]);
    expect(parseAcceptLanguage(undefined)).toEqual([]);
    expect(parseAcceptLanguage('')).toEqual([]);
  });
});

describe('publication lifecycle', () => {
  it('allows only the defined transitions', () => {
    expect(transition('Draft', 'submit')).toBe('Submitted');
    expect(transition('Submitted', 'publish')).toBe('Published');
    expect(transition('Unpublished', 'publish')).toBe('Published');
    expect(transition('Published', 'unpublish')).toBe('Unpublished');
    const invalid = expect.objectContaining({ code: 'invalid_state_transition' });
    expect(() => transition('Draft', 'publish')).toThrow(invalid);
    expect(() => transition('Published', 'publish')).toThrow(invalid);
    expect(() => transition('Submitted', 'submit')).toThrow(invalid);
    expect(() => transition('Draft', 'unpublish')).toThrow(invalid);
    expect(() => transition('Unpublished', 'submit')).toThrow(invalid);
  });

  it('resolves localized content by preference, then en, then nothing (never another dialect)', () => {
    const all = [{ locale: 'en' }, { locale: 'ar-PS' }, { locale: 'ar-JO' }];
    expect(resolveLocalization(all, ['AR-ps'])?.locale).toBe('ar-PS');
    expect(resolveLocalization(all, ['fr'])?.locale).toBe('en');
    expect(
      resolveLocalization([{ locale: 'ar-PS' }, { locale: 'ar-JO' }], ['ar-SA']),
    ).toBeUndefined();
    expect(resolveLocalization([{ locale: 'en' }, { locale: 'ar-PS' }], ['ar-SA'])?.locale).toBe(
      'en',
    );
    expect(resolveLocalization([], ['en'])).toBeUndefined();
  });
});

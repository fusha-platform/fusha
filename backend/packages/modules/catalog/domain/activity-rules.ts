import { ApplicationError } from '../../../shared/src/kernel/application-error';

export type ActivityStatus = 'Draft' | 'Submitted' | 'Published' | 'Unpublished';
export type ActivityAction = 'submit' | 'publish' | 'unpublish';

const NEXT_STATUS: Record<ActivityAction, Partial<Record<ActivityStatus, ActivityStatus>>> = {
  submit: { Draft: 'Submitted' },
  publish: { Submitted: 'Published', Unpublished: 'Published' },
  unpublish: { Published: 'Unpublished' },
};

/** The status after `action`, or `invalid_state_transition` when `from` does not allow it. */
export function transition(from: ActivityStatus, action: ActivityAction): ActivityStatus {
  const next = NEXT_STATUS[action][from];
  if (!next) throw CatalogErrors.invalidTransition();
  return next;
}

/**
 * The content a customer sees: the first of the caller's preferred locales (case-insensitive)
 * that has content, then `en`, then nothing: never another locale, so a dialect is never
 * substituted for another.
 */
export function resolveLocalization<T extends { locale: string }>(
  localizations: readonly T[],
  preferredLocales: readonly string[],
): T | undefined {
  for (const tag of [...preferredLocales, CATEGORY_NAME_FALLBACK_LOCALE]) {
    const hit = localizations.find((entry) => entry.locale.toLowerCase() === tag.toLowerCase());
    if (hit) return hit;
  }
  return undefined;
}

/** The provider-authored content of one locale. */
export interface LocalizedContent {
  title: string;
  description?: string;
}

/** One locale's content as stored in a version. `locale` is a code from the locale registry. */
export interface Localization {
  locale: string;
  title: string;
  description: string | null;
}

/**
 * The full locale set of the next version: `locale` gets `content` and every other locale is kept
 * unchanged. Null when `content` equals what the locale already holds, so repeating the same
 * edit adds no version (idempotent).
 */
export function withLocalization(
  current: readonly Localization[],
  locale: string,
  content: LocalizedContent,
): Localization[] | null {
  const next = { locale, title: content.title, description: content.description ?? null };
  const existing = current.find((entry) => entry.locale === locale);
  if (existing?.title === next.title && existing.description === next.description) return null;
  return [...current.filter((entry) => entry.locale !== locale), next];
}

/**
 * The required locales that have no content. The required set comes from the locale registry,
 * never from code, so adding or requiring a language needs no change here.
 */
export function missingLocales(
  required: readonly string[],
  localizations: readonly { locale: string }[],
): string[] {
  const present = new Set(localizations.map((entry) => entry.locale));
  return required.filter((locale) => !present.has(locale));
}

export type CategoryStatus = 'Active' | 'Disabled';
export type CategoryRole = 'Primary' | 'Secondary';

/** One category of a version, as stored. */
export interface CategoryAssignment {
  categoryId: string;
  role: CategoryRole;
}

/**
 * Category assignment changes. Each returns the category set of the next version, or null when
 * nothing changes (the edit is then idempotent). Only additions check the category's status: a
 * Disabled category is never newly assigned (`category_disabled`), but an existing assignment to
 * it stays until it is removed explicitly, and other edits carry it forward untouched.
 */
export function setPrimaryCategory(
  current: readonly CategoryAssignment[],
  category: { id: string; status: CategoryStatus },
): CategoryAssignment[] | null {
  const existing = current.find((entry) => entry.categoryId === category.id);
  if (existing?.role === 'Primary') return null;
  if (existing) throw CatalogErrors.duplicateCategory();
  if (category.status !== 'Active') throw CatalogErrors.categoryDisabled();
  return [
    ...current.filter((entry) => entry.role !== 'Primary'),
    { categoryId: category.id, role: 'Primary' },
  ];
}

export function addSecondaryCategory(
  current: readonly CategoryAssignment[],
  category: { id: string; status: CategoryStatus },
): CategoryAssignment[] | null {
  const existing = current.find((entry) => entry.categoryId === category.id);
  if (existing?.role === 'Secondary') return null;
  if (existing) throw CatalogErrors.duplicateCategory();
  if (category.status !== 'Active') throw CatalogErrors.categoryDisabled();
  return [...current, { categoryId: category.id, role: 'Secondary' }];
}

/** Removes the Primary Category, or one Secondary Category, whatever its status. */
export function removeCategory(
  current: readonly CategoryAssignment[],
  match: { role: 'Primary' } | { role: 'Secondary'; categoryId: string },
): CategoryAssignment[] | null {
  const keep = current.filter(
    (entry) =>
      entry.role !== match.role || ('categoryId' in match && entry.categoryId !== match.categoryId),
  );
  return keep.length === current.length ? null : keep;
}

/** The last locale tried before a category's code is shown. */
export const CATEGORY_NAME_FALLBACK_LOCALE = 'en';

/**
 * A category's display name: the first of the caller's preferred locales (in order, matched
 * case-insensitively) that has a name, then `en`, then the category code. `nameLocale` says which
 * locale the name is in, or null when it is the code.
 */
export function localizedName(
  code: string,
  translations: readonly { locale: string; name: string }[],
  preferredLocales: readonly string[],
): { name: string; nameLocale: string | null } {
  for (const tag of [...preferredLocales, CATEGORY_NAME_FALLBACK_LOCALE]) {
    const hit = translations.find((entry) => entry.locale.toLowerCase() === tag.toLowerCase());
    if (hit) return { name: hit.name, nameLocale: hit.locale };
  }
  return { name: code, nameLocale: null };
}

/**
 * Publication readiness of one version: content in every required locale and exactly one Primary
 * Category that is still Active. Secondary categories are optional and never block readiness.
 */
export function evaluateReadiness(
  requiredLocales: readonly string[],
  localizations: readonly { locale: string }[],
  categories: readonly { role: CategoryRole; status: CategoryStatus }[],
): { missingLocales: string[]; hasValidPrimaryCategory: boolean; ready: boolean } {
  const missing = missingLocales(requiredLocales, localizations);
  const primaries = categories.filter((category) => category.role === 'Primary');
  const hasValidPrimaryCategory = primaries.length === 1 && primaries[0]!.status === 'Active';
  return {
    missingLocales: missing,
    hasValidPrimaryCategory,
    ready: missing.length === 0 && hasValidPrimaryCategory,
  };
}

export const CatalogErrors = {
  invalidTransition: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_state_transition',
      category: 'business',
      message: 'The activity status does not allow this action.',
    }),
  notReady: (): ApplicationError =>
    new ApplicationError({
      code: 'activity_not_ready',
      category: 'business',
      message: 'The activity does not meet every publication requirement.',
    }),
  published: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_state_transition',
      category: 'business',
      message: 'A published activity cannot be edited. Unpublish it first.',
    }),
  unknownBranch: (): ApplicationError =>
    new ApplicationError({
      code: 'unknown_branch',
      category: 'request',
      message: 'The branch does not exist, is not active, or belongs to another organization.',
    }),
  invalidMedia: (message: string): ApplicationError =>
    new ApplicationError({ code: 'invalid_media', category: 'request', message }),
  unknownMedia: (): ApplicationError =>
    new ApplicationError({
      code: 'unknown_media',
      category: 'request',
      message: 'A media asset does not exist or belongs to another organization.',
    }),
  mediaAlreadyRegistered: (): ApplicationError =>
    new ApplicationError({
      code: 'media_already_registered',
      category: 'business',
      message: 'A media asset with this storage key is already registered.',
    }),
  storyNotReady: (): ApplicationError =>
    new ApplicationError({
      code: 'story_not_ready',
      category: 'business',
      message: 'The story needs at least one item with Published status.',
    }),
  invalidTarget: (): ApplicationError =>
    new ApplicationError({
      code: 'validation_failed',
      category: 'request',
      message: 'Give exactly one of activityId and categoryId.',
    }),
  invalidSchedule: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_schedule',
      category: 'request',
      message: 'A visibility window must end after it starts.',
    }),
  notFound: (): ApplicationError =>
    new ApplicationError({
      code: 'not_found',
      category: 'not_found',
      message: 'The resource does not exist or is not visible to you.',
    }),
  invalidCursor: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_cursor',
      category: 'request',
      message: 'The pagination cursor is invalid.',
    }),
  unsupportedLocale: (): ApplicationError =>
    new ApplicationError({
      code: 'unsupported_locale',
      category: 'request',
      message: 'Activity content cannot be written in this locale.',
    }),
  duplicateCategory: (): ApplicationError =>
    new ApplicationError({
      code: 'duplicate_category',
      category: 'business',
      message: 'The category is already assigned in the other role. Remove it there first.',
    }),
  unknownCategory: (): ApplicationError =>
    new ApplicationError({
      code: 'unknown_category',
      category: 'request',
      message: 'The category does not exist.',
    }),
  categoryDisabled: (): ApplicationError =>
    new ApplicationError({
      code: 'category_disabled',
      category: 'business',
      message: 'The category is disabled and cannot be newly assigned.',
    }),
};

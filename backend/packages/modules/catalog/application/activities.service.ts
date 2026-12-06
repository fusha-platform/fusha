import { Injectable } from '@nestjs/common';
import { AuditService } from '../../audit';
import type { OrganizationAccess } from '../../providers';
import { OrganizationsService } from '../../providers';
import type { MediaAsset, Prisma } from '../../../shared/src/generated/prisma/client';
import type { Page, PageQuery } from '../../../shared/src/http/pagination';
import { DEFAULT_PAGE_SIZE, pageArgs, toPage } from '../../../shared/src/http/pagination';
import type { ActivityMediaView } from './media-views';
import { toMediaAssetView } from './media-views';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type {
  ActivityAction,
  ActivityStatus,
  CategoryAssignment,
  CategoryRole,
  CategoryStatus,
  Localization,
  LocalizedContent,
} from '../domain/activity-rules';
import type { GalleryRequest } from '../domain/media-rules';
import { buildGallery } from '../domain/media-rules';
import {
  addSecondaryCategory,
  CatalogErrors,
  evaluateReadiness,
  localizedName,
  removeCategory,
  setPrimaryCategory,
  transition,
  withLocalization,
} from '../domain/activity-rules';

/** Response shapes, matching the Management contract schemas of the same names. */
export interface ActivityLocalizationView {
  locale: string;
  title: string;
  description?: string;
}

export interface ActivityCategoryView {
  id: string;
  code: string;
  name: string;
  nameLocale: string | null;
  status: CategoryStatus;
}

export interface ActivityView {
  id: string;
  organizationId: string;
  status: ActivityStatus;
  versionNumber: number;
  localizations: ActivityLocalizationView[];
  primaryCategory?: ActivityCategoryView;
  secondaryCategories: ActivityCategoryView[];
  media: ActivityMediaView[];
  branchId?: string;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ActivityVersionView {
  id: string;
  activityId: string;
  versionNumber: number;
  localizations: ActivityLocalizationView[];
  primaryCategory?: ActivityCategoryView;
  secondaryCategories: ActivityCategoryView[];
  media: ActivityMediaView[];
  branchId?: string;
  createdById: string;
  createdAt: Date;
}

export interface PublicationReadinessView {
  activityId: string;
  versionNumber: number;
  ready: boolean;
  requiredLocales: string[];
  missingLocales: string[];
  hasValidPrimaryCategory: boolean;
}

/** A category change, by assignment. See the domain functions of the same names. */
export type CategoryChange =
  | { kind: 'setPrimary'; categoryId: string }
  | { kind: 'removePrimary' }
  | { kind: 'addSecondary'; categoryId: string }
  | { kind: 'removeSecondary'; categoryId: string };

const ACTION_AUDIT: Record<ActivityAction, string> = {
  submit: 'activity.submitted',
  publish: 'activity.published',
  unpublish: 'activity.unpublished',
};

type CategoryRow = {
  id: string;
  code: string;
  status: CategoryStatus;
  translations: { locale: string; name: string }[];
};
type ContentRow = {
  branchId: string | null;
  localizations: Localization[];
  media: { isCover: boolean; mediaAsset: MediaAsset }[];
  categories: { role: CategoryRole; category: CategoryRow }[];
};
type VersionRow = ContentRow & {
  id: string;
  activityId: string;
  versionNumber: number;
  createdById: string;
  createdAt: Date;
};

/** What every version holds: content per locale and its categories. */
interface Snapshot {
  branchId: string | null;
  localizations: Localization[];
  categories: CategoryAssignment[];
  media: { mediaAssetId: string; isCover: boolean }[];
}

const CATEGORY = {
  id: true,
  code: true,
  status: true,
  translations: { select: { locale: true, name: true } },
} as const;

const CONTENT = {
  localizations: true,
  categories: { include: { category: { select: CATEGORY } } },
  media: { orderBy: { position: 'asc' }, include: { mediaAsset: true } },
} as const;

/** The newest version with all of its content, loaded with every activity. */
const LATEST = {
  versions: { orderBy: { versionNumber: 'desc' }, take: 1, include: CONTENT },
} as const;

/**
 * Provider-owned activity drafts, their localized content, categories and version history. Every
 * method runs after OrganizationAccessService authorized the caller for `access.organizationId`,
 * and every lookup is scoped to that organization, so an activity id from another organization is
 * not found (resource-ID substitution). Content is never overwritten: each change adds a version
 * holding every locale and every category, so one change keeps everything else as it was.
 * `languages` are the caller's preferred locales for category names, most preferred first.
 */
@Injectable()
export class ActivitiesService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly organizations: OrganizationsService,
  ) {}

  public async list(
    access: OrganizationAccess,
    query: PageQuery,
    languages: readonly string[],
  ): Promise<Page<ActivityView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.activity.findMany({
      where: { AND: [{ organizationId: access.organizationId }, args.where] },
      include: LATEST,
      take: args.take,
      orderBy: args.orderBy,
    });
    return toPage(rows, query, (row) => toActivityView(row, languages));
  }

  public async get(
    access: OrganizationAccess,
    activityId: string,
    languages: readonly string[],
  ): Promise<ActivityView> {
    return toActivityView(await this.find(access, activityId), languages);
  }

  /** The categories that can be assigned now: every Active one, by code, with its name. */
  public async listCategories(
    languages: readonly string[],
  ): Promise<{ items: ActivityCategoryView[] }> {
    const rows = await this.prisma.activityCategory.findMany({
      where: { status: 'Active' },
      select: CATEGORY,
      orderBy: { code: 'asc' },
    });
    return { items: rows.map((row) => toCategoryView(row, languages)) };
  }

  /**
   * Starts a draft without categories. Any subset of the supported locales is accepted; drafts
   * may be incomplete.
   */
  public async create(
    actorId: string,
    access: OrganizationAccess,
    localizations: (LocalizedContent & { locale: string })[],
    languages: readonly string[],
  ): Promise<ActivityView> {
    await this.assertSupported(localizations.map((entry) => entry.locale));
    return this.prisma.$transaction(async (tx) => {
      const activity = await tx.activity.create({
        data: {
          organizationId: access.organizationId,
          currentVersion: 1,
          versions: {
            create: {
              versionNumber: 1,
              createdById: actorId,
              localizations: {
                create: localizations.map((entry) => ({
                  locale: entry.locale,
                  title: entry.title,
                  description: entry.description ?? null,
                })),
              },
            },
          },
        },
        include: LATEST,
      });
      await this.audit.record(tx, {
        actor: { type: 'user', userId: actorId },
        action: 'activity.created',
        targetType: 'activity',
        targetId: activity.id,
        newState: { status: activity.status, versionNumber: 1 },
        metadata: {
          organizationId: access.organizationId,
          locales: localizations.map((entry) => entry.locale),
        },
      });
      return toActivityView(activity, languages);
    });
  }

  /** Replaces one locale's content in a new version; other locales and categories are kept. */
  public async updateLocalization(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    locale: string,
    content: LocalizedContent,
    languages: readonly string[],
  ): Promise<ActivityView> {
    await this.assertSupported([locale]);
    return this.appendVersion(
      actorId,
      access,
      activityId,
      languages,
      async (current) => {
        const localizations = withLocalization(current.localizations, locale, content);
        return localizations && { ...current, localizations };
      },
      { locale },
    );
  }

  /**
   * Changes one category assignment in a new version; every locale and every other assignment,
   * including ones to categories disabled since, is kept. Only additions check the category:
   * it must exist (`unknown_category`) and be Active (`category_disabled`). The category row is
   * read with FOR SHARE, so it cannot be disabled while the assignment commits.
   */
  public async changeCategories(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    change: CategoryChange,
    languages: readonly string[],
  ): Promise<ActivityView> {
    return this.appendVersion(
      actorId,
      access,
      activityId,
      languages,
      async (current, tx) => {
        const categories = current.categories;
        switch (change.kind) {
          case 'setPrimary':
            return withCategories(
              current,
              setPrimaryCategory(categories, await lockCategory(tx, change.categoryId)),
            );
          case 'addSecondary':
            return withCategories(
              current,
              addSecondaryCategory(categories, await lockCategory(tx, change.categoryId)),
            );
          case 'removePrimary':
            return withCategories(current, removeCategory(categories, { role: 'Primary' }));
          case 'removeSecondary':
            return withCategories(
              current,
              removeCategory(categories, { role: 'Secondary', categoryId: change.categoryId }),
            );
        }
      },
      { categoryChange: change },
    );
  }

  /**
   * Every stored version with its full content, newest first. Paged by version number, which is
   * the true edit order (timestamps of concurrent edits need not be), behind the same opaque
   * `cursor` and `limit`.
   */
  public async listVersions(
    access: OrganizationAccess,
    activityId: string,
    query: PageQuery,
    languages: readonly string[],
  ): Promise<Page<ActivityVersionView>> {
    const activity = await this.prisma.activity.findFirst({
      where: { id: activityId, organizationId: access.organizationId },
      select: { id: true },
    });
    if (!activity) throw CatalogErrors.notFound();
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;
    const before = query.cursor === undefined ? undefined : decodeVersionCursor(query.cursor);
    const rows = await this.prisma.activityVersion.findMany({
      where: { activityId, ...(before === undefined ? {} : { versionNumber: { lt: before } }) },
      orderBy: { versionNumber: 'desc' },
      include: CONTENT,
      take: limit + 1,
    });
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return {
      items: items.map((row) => toVersionView(row, languages)),
      nextCursor:
        rows.length > limit && last
          ? Buffer.from(String(last.versionNumber)).toString('base64url')
          : null,
    };
  }

  /**
   * Whether the newest version meets every current publication requirement: content in each
   * locale the registry requires, and one Primary Category that is still Active. Read-only: it
   * changes no state. The future publication command calls it too.
   */
  public async publicationReadiness(
    access: OrganizationAccess,
    activityId: string,
  ): Promise<PublicationReadinessView> {
    const activity = await this.find(access, activityId);
    const readiness = await this.readinessOf(this.prisma, activity.versions[0]!);
    return { activityId, versionNumber: activity.currentVersion, ...readiness };
  }

  /** Draft to Submitted. Needs a ready newest version. */
  public submit(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    languages: readonly string[],
  ): Promise<ActivityView> {
    return this.changeStatus(actorId, access, activityId, 'submit', languages);
  }

  /**
   * Submitted or Unpublished to Published. Needs a ready newest version, which is pinned as the
   * one customers see until the activity is unpublished and published again.
   */
  public publish(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    languages: readonly string[],
  ): Promise<ActivityView> {
    return this.changeStatus(actorId, access, activityId, 'publish', languages);
  }

  public unpublish(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    languages: readonly string[],
  ): Promise<ActivityView> {
    return this.changeStatus(actorId, access, activityId, 'unpublish', languages);
  }

  /**
   * Sets or clears (null) the branch where the activity takes place, in a new version. The branch
   * must be an Active branch of the same organization.
   */
  public async setLocation(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    branchId: string | null,
    languages: readonly string[],
  ): Promise<ActivityView> {
    if (
      branchId !== null &&
      !(await this.organizations.hasActiveBranch(access.organizationId, branchId))
    ) {
      throw CatalogErrors.unknownBranch();
    }
    return this.appendVersion(
      actorId,
      access,
      activityId,
      languages,
      async (current) => (current.branchId === branchId ? null : { ...current, branchId }),
      { branchId },
    );
  }

  /**
   * Replaces the gallery in a new version: `items` in display order, at most one cover and it is an
   * image. Every asset must belong to the organization. Repeating the current gallery adds no version.
   */
  public async setMedia(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    items: readonly GalleryRequest[],
    languages: readonly string[],
  ): Promise<ActivityView> {
    return this.appendVersion(
      actorId,
      access,
      activityId,
      languages,
      async (current, tx) => {
        const assets = await tx.mediaAsset.findMany({
          where: {
            id: { in: items.map((item) => item.mediaId) },
            organizationId: access.organizationId,
          },
          select: { id: true, type: true },
        });
        const media = buildGallery(items, new Map(assets.map((asset) => [asset.id, asset.type])));
        const same =
          media.length === current.media.length &&
          media.every(
            (entry, index) =>
              entry.mediaAssetId === current.media[index]!.mediaAssetId &&
              entry.isCover === current.media[index]!.isCover,
          );
        return same ? null : { ...current, media };
      },
      { mediaCount: items.length },
    );
  }

  /**
   * Locks the activity row, applies the transition and, for publication, pins the newest version.
   * Readiness is judged inside the lock, so it cannot change between the check and the write.
   */
  private async changeStatus(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    action: ActivityAction,
    languages: readonly string[],
  ): Promise<ActivityView> {
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, access, activityId);
      const current = await tx.activity.findUniqueOrThrow({
        where: { id: activityId },
        include: LATEST,
      });
      const status = transition(current.status, action);
      const latest = current.versions[0]!;
      if (action !== 'unpublish' && !(await this.readinessOf(tx, latest)).ready) {
        throw CatalogErrors.notReady();
      }
      const activity = await tx.activity.update({
        where: { id: activityId },
        data:
          action === 'publish'
            ? { status, publishedVersionId: latest.id, publishedAt: new Date() }
            : { status },
        include: LATEST,
      });
      await this.audit.record(tx, {
        actor: { type: 'user', userId: actorId },
        action: ACTION_AUDIT[action],
        targetType: 'activity',
        targetId: activityId,
        previousState: { status: current.status },
        newState: { status, versionNumber: current.currentVersion },
        metadata: { organizationId: access.organizationId },
      });
      return toActivityView(activity, languages);
    });
  }

  private async readinessOf(
    db: Prisma.TransactionClient,
    latest: ContentRow,
  ): Promise<Omit<PublicationReadinessView, 'activityId' | 'versionNumber'>> {
    const required = await db.catalogLocale.findMany({
      where: { requiredForPublication: true },
      select: { code: true },
    });
    const requiredLocales = required.map((entry) => entry.code).sort();
    const result = evaluateReadiness(
      requiredLocales,
      latest.localizations,
      latest.categories.map((entry) => ({ role: entry.role, status: entry.category.status })),
    );
    return {
      ready: result.ready,
      requiredLocales,
      missingLocales: result.missingLocales,
      hasValidPrimaryCategory: result.hasValidPrimaryCategory,
    };
  }

  private async lock(
    tx: Prisma.TransactionClient,
    access: OrganizationAccess,
    activityId: string,
  ): Promise<void> {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM activities
      WHERE id = ${activityId}::uuid AND organization_id = ${access.organizationId}::uuid
      FOR UPDATE`;
    if (locked.length === 0) throw CatalogErrors.notFound();
  }

  /**
   * Adds the next version, built by `change` from the newest one; `change` returns null when
   * nothing would change (the edit is then idempotent). The activity row is locked first, so
   * concurrent edits get consecutive version numbers and each builds on the newest version.
   */
  private async appendVersion(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    languages: readonly string[],
    change: (current: Snapshot, tx: Prisma.TransactionClient) => Promise<Snapshot | null>,
    metadata: Prisma.InputJsonObject,
  ): Promise<ActivityView> {
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, access, activityId);
      const current = await tx.activity.findUniqueOrThrow({
        where: { id: activityId },
        include: LATEST,
      });
      if (current.status === 'Published') throw CatalogErrors.published();
      const latest = current.versions[0]!;
      const next = await change(
        {
          branchId: latest.branchId,
          localizations: latest.localizations,
          categories: latest.categories.map((entry) => ({
            categoryId: entry.categoryId,
            role: entry.role,
          })),
          media: latest.media.map((entry) => ({
            mediaAssetId: entry.mediaAssetId,
            isCover: entry.isCover,
          })),
        },
        tx,
      );
      if (!next) return toActivityView(current, languages);

      const activity = await tx.activity.update({
        where: { id: activityId },
        data: {
          currentVersion: { increment: 1 },
          ...(current.status === 'Submitted' ? { status: 'Draft' as const } : {}),
        },
      });
      const version = await tx.activityVersion.create({
        data: {
          activityId,
          versionNumber: activity.currentVersion,
          createdById: actorId,
          branchId: next.branchId,
          localizations: {
            create: next.localizations.map(({ locale, title, description }) => ({
              locale,
              title,
              description,
            })),
          },
          categories: {
            create: next.categories.map(({ categoryId, role }) => ({ categoryId, role })),
          },
          media: {
            create: next.media.map(({ mediaAssetId, isCover }, position) => ({
              mediaAssetId,
              isCover,
              position,
            })),
          },
        },
        include: CONTENT,
      });
      await this.audit.record(tx, {
        actor: { type: 'user', userId: actorId },
        action: 'activity.updated',
        targetType: 'activity',
        targetId: activityId,
        previousState: { versionNumber: current.currentVersion },
        newState: { versionNumber: activity.currentVersion },
        metadata: { organizationId: access.organizationId, ...metadata },
      });
      return toActivityView({ ...activity, versions: [version] }, languages);
    });
  }

  private async find(access: OrganizationAccess, activityId: string) {
    const row = await this.prisma.activity.findFirst({
      where: { id: activityId, organizationId: access.organizationId },
      include: LATEST,
    });
    if (!row) throw CatalogErrors.notFound();
    return row;
  }

  /** Content is written only in locales of the registry, matched exactly. */
  private async assertSupported(locales: string[]): Promise<void> {
    const known = await this.prisma.catalogLocale.count({ where: { code: { in: locales } } });
    if (known !== new Set(locales).size) throw CatalogErrors.unsupportedLocale();
  }
}

/** The category to assign, with its status held steady until the transaction ends. */
async function lockCategory(
  tx: Prisma.TransactionClient,
  categoryId: string,
): Promise<{ id: string; status: CategoryStatus }> {
  const [category] = await tx.$queryRaw<{ id: string; status: CategoryStatus }[]>`
    SELECT id, status::text AS status FROM activity_categories
    WHERE id = ${categoryId}::uuid
    FOR SHARE`;
  if (!category) throw CatalogErrors.unknownCategory();
  return category;
}

function withCategories(
  current: Snapshot,
  categories: CategoryAssignment[] | null,
): Snapshot | null {
  return categories && { ...current, categories };
}

function decodeVersionCursor(cursor: string): number {
  const text = Buffer.from(cursor, 'base64url').toString('utf8');
  if (!/^[1-9]\d{0,8}$/.test(text)) throw CatalogErrors.invalidCursor();
  return Number(text);
}

function toCategoryView(row: CategoryRow, languages: readonly string[]): ActivityCategoryView {
  return {
    id: row.id,
    code: row.code,
    ...localizedName(row.code, row.translations, languages),
    status: row.status,
  };
}

function toLocalizationView(row: Localization): ActivityLocalizationView {
  return {
    locale: row.locale,
    title: row.title,
    ...(row.description === null ? {} : { description: row.description }),
  };
}

/** Localizations in locale order and categories split by role, Secondary ones in code order. */
function toContentView(
  row: ContentRow,
  languages: readonly string[],
): {
  localizations: ActivityLocalizationView[];
  primaryCategory?: ActivityCategoryView;
  secondaryCategories: ActivityCategoryView[];
  media: ActivityMediaView[];
} {
  const primary = row.categories.find((entry) => entry.role === 'Primary');
  return {
    localizations: [...row.localizations]
      .sort((a, b) => (a.locale < b.locale ? -1 : 1))
      .map(toLocalizationView),
    media: row.media.map((entry) => ({
      isCover: entry.isCover,
      asset: toMediaAssetView(entry.mediaAsset),
    })),
    ...(row.branchId === null ? {} : { branchId: row.branchId }),
    ...(primary ? { primaryCategory: toCategoryView(primary.category, languages) } : {}),
    secondaryCategories: row.categories
      .filter((entry) => entry.role === 'Secondary')
      .map((entry) => toCategoryView(entry.category, languages))
      .sort((a, b) => (a.code < b.code ? -1 : 1)),
  };
}

function toActivityView(
  row: {
    id: string;
    organizationId: string;
    status: ActivityStatus;
    currentVersion: number;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    versions: ContentRow[];
  },
  languages: readonly string[],
): ActivityView {
  return {
    id: row.id,
    organizationId: row.organizationId,
    status: row.status,
    versionNumber: row.currentVersion,
    ...toContentView(row.versions[0]!, languages),
    ...(row.publishedAt === null ? {} : { publishedAt: row.publishedAt }),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toVersionView(row: VersionRow, languages: readonly string[]): ActivityVersionView {
  return {
    id: row.id,
    activityId: row.activityId,
    versionNumber: row.versionNumber,
    ...toContentView(row, languages),
    createdById: row.createdById,
    createdAt: row.createdAt,
  };
}

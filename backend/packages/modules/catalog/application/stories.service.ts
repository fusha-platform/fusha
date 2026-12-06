import { Injectable } from '@nestjs/common';
import type { OrganizationAccess } from '../../providers';
import { AuditService } from '../../audit';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import type { Page, PageQuery } from '../../../shared/src/http/pagination';
import { pageArgs, toPage } from '../../../shared/src/http/pagination';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import { CatalogErrors } from '../domain/activity-rules';
import { assertWindow } from '../domain/media-rules';
import type { PublicationStatus, StoryAction } from '../domain/story-rules';
import { assertStoryReady, storyTransition } from '../domain/story-rules';
import type { MediaAssetView } from './media-views';
import { toMediaAssetView } from './media-views';

export interface StoryItemInput {
  mediaId: string;
  durationMs: number;
  status: PublicationStatus;
  startsAt?: Date;
  endsAt?: Date;
}

export interface StoryContentInput {
  localizations: { locale: string; title: string }[];
  sortOrder?: number;
  startsAt?: Date;
  endsAt?: Date;
  items: StoryItemInput[];
}

export interface StoryView {
  id: string;
  organizationId?: string;
  activityId?: string;
  categoryId?: string;
  status: PublicationStatus;
  sortOrder: number;
  startsAt?: Date;
  endsAt?: Date;
  localizations: { locale: string; title: string }[];
  items: {
    id: string;
    position: number;
    status: PublicationStatus;
    durationMs: number;
    startsAt?: Date;
    endsAt?: Date;
    media: MediaAssetView;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const INCLUDE = {
  localizations: true,
  items: { orderBy: { position: 'asc' }, include: { mediaAsset: true } },
} as const;

type Row = Prisma.StoryGetPayload<{ include: typeof INCLUDE }>;

/** Exactly one of the two: a platform story targets an activity or a category. */
export interface PlatformStoryTarget {
  activityId?: string;
  categoryId?: string;
}

const AUDIT: Record<StoryAction, string> = {
  publish: 'story.published',
  unpublish: 'story.unpublished',
};

/**
 * Stories of one owner: an organization's own activities, or the platform (`organizationId` null,
 * target an activity or a category). Every lookup is scoped to the owner, so ids of other owners
 * are not found. Stories are edited in place; what customers see is decided at read time by
 * status, windows and the target's visibility. The caller authorized the actor beforehand
 * (organization permission, or the platform permission `promotions.manage`).
 */
@Injectable()
export class StoriesService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  public list(access: OrganizationAccess, query: PageQuery): Promise<Page<StoryView>> {
    return this.page(access.organizationId, query);
  }

  public listPlatform(query: PageQuery): Promise<Page<StoryView>> {
    return this.page(null, query);
  }

  private async page(organizationId: string | null, query: PageQuery): Promise<Page<StoryView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.story.findMany({
      where: { AND: [{ organizationId }, args.where] },
      include: INCLUDE,
      take: args.take,
      orderBy: args.orderBy,
    });
    return toPage(rows, query, toView);
  }

  public get(access: OrganizationAccess, storyId: string): Promise<StoryView> {
    return this.find(access.organizationId, storyId);
  }

  public getPlatform(storyId: string): Promise<StoryView> {
    return this.find(null, storyId);
  }

  private async find(organizationId: string | null, storyId: string): Promise<StoryView> {
    const row = await this.prisma.story.findFirst({
      where: { id: storyId, organizationId },
      include: INCLUDE,
    });
    if (!row) throw CatalogErrors.notFound();
    return toView(row);
  }

  public create(
    actorId: string,
    access: OrganizationAccess,
    activityId: string,
    input: StoryContentInput,
  ): Promise<StoryView> {
    return this.insert(actorId, access.organizationId, { activityId }, input);
  }

  /** A platform story targets a category only: the schema ties an activity story to its organization. */
  public createPlatform(
    actorId: string,
    categoryId: string,
    input: StoryContentInput,
  ): Promise<StoryView> {
    return this.insert(actorId, null, { categoryId }, input);
  }

  private async insert(
    actorId: string,
    organizationId: string | null,
    target: PlatformStoryTarget,
    input: StoryContentInput,
  ): Promise<StoryView> {
    return this.prisma.$transaction(async (tx) => {
      await assertTarget(tx, organizationId, target);
      await this.validate(tx, organizationId, input);
      const row = await tx.story.create({
        data: {
          organizationId,
          activityId: target.activityId ?? null,
          categoryId: target.categoryId ?? null,
          createdById: actorId,
          ...scalars(input),
          localizations: { create: input.localizations },
          items: { create: itemRows(input.items) },
        },
        include: INCLUDE,
      });
      await this.record(tx, actorId, organizationId, 'story.created', row.id, null, row.status);
      return toView(row);
    });
  }

  public update(
    actorId: string,
    access: OrganizationAccess,
    storyId: string,
    input: StoryContentInput,
  ): Promise<StoryView> {
    return this.replace(actorId, access.organizationId, storyId, input);
  }

  public updatePlatform(
    actorId: string,
    storyId: string,
    input: StoryContentInput,
  ): Promise<StoryView> {
    return this.replace(actorId, null, storyId, input);
  }

  private async replace(
    actorId: string,
    organizationId: string | null,
    storyId: string,
    input: StoryContentInput,
  ): Promise<StoryView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.lock(tx, organizationId, storyId);
      await this.validate(tx, organizationId, input);
      if (current === 'Published') assertStoryReady(input.items);
      await tx.storyLocalization.deleteMany({ where: { storyId } });
      await tx.storyItem.deleteMany({ where: { storyId } });
      const row = await tx.story.update({
        where: { id: storyId },
        data: {
          ...scalars(input),
          localizations: { create: input.localizations },
          items: { create: itemRows(input.items) },
        },
        include: INCLUDE,
      });
      await this.record(tx, actorId, organizationId, 'story.updated', storyId, current, row.status);
      return toView(row);
    });
  }

  public publish(actorId: string, access: OrganizationAccess, storyId: string): Promise<StoryView> {
    return this.changeStatus(actorId, access.organizationId, storyId, 'publish');
  }

  public unpublish(
    actorId: string,
    access: OrganizationAccess,
    storyId: string,
  ): Promise<StoryView> {
    return this.changeStatus(actorId, access.organizationId, storyId, 'unpublish');
  }

  public publishPlatform(actorId: string, storyId: string): Promise<StoryView> {
    return this.changeStatus(actorId, null, storyId, 'publish');
  }

  public unpublishPlatform(actorId: string, storyId: string): Promise<StoryView> {
    return this.changeStatus(actorId, null, storyId, 'unpublish');
  }

  /** Gives the listed platform stories `sortOrder` 0, 1, ... in list order, in one transaction. */
  public async reorderPlatform(actorId: string, ids: readonly string[]): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Locking in id order keeps two reorders of the same stories from deadlocking.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM stories
        WHERE id = ANY(${[...ids]}::uuid[]) AND organization_id IS NULL
        ORDER BY id FOR UPDATE`;
      if (locked.length !== ids.length) throw CatalogErrors.notFound();
      for (const [sortOrder, id] of ids.entries()) {
        await tx.story.update({ where: { id }, data: { sortOrder } });
        await this.audit.record(tx, {
          actor: { type: 'user', userId: actorId },
          action: 'story.reordered',
          targetType: 'story',
          targetId: id,
          newState: { sortOrder },
          metadata: { organizationId: null },
        });
      }
    });
  }

  private async changeStatus(
    actorId: string,
    organizationId: string | null,
    storyId: string,
    action: StoryAction,
  ): Promise<StoryView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.lock(tx, organizationId, storyId);
      const items = await tx.storyItem.findMany({ where: { storyId }, select: { status: true } });
      const status = storyTransition(current, action);
      if (action === 'publish') assertStoryReady(items);
      const row = await tx.story.update({
        where: { id: storyId },
        data: { status },
        include: INCLUDE,
      });
      await this.record(tx, actorId, organizationId, AUDIT[action], storyId, current, status);
      return toView(row);
    });
  }

  /** Locks the story row of the owner and returns its status. */
  private async lock(
    tx: Prisma.TransactionClient,
    organizationId: string | null,
    storyId: string,
  ): Promise<PublicationStatus> {
    const locked = await tx.$queryRaw<{ status: PublicationStatus }[]>`
      SELECT status FROM stories
      WHERE id = ${storyId}::uuid AND organization_id IS NOT DISTINCT FROM ${organizationId}::uuid
      FOR UPDATE`;
    if (locked.length === 0) throw CatalogErrors.notFound();
    return locked[0]!.status;
  }

  private async validate(
    tx: Prisma.TransactionClient,
    organizationId: string | null,
    input: StoryContentInput,
  ): Promise<void> {
    assertWindow(input.startsAt, input.endsAt);
    for (const item of input.items) assertWindow(item.startsAt, item.endsAt);
    const locales = new Set(input.localizations.map((entry) => entry.locale));
    if (locales.size !== input.localizations.length) throw CatalogErrors.unsupportedLocale();
    const known = await tx.catalogLocale.count({ where: { code: { in: [...locales] } } });
    if (known !== locales.size) throw CatalogErrors.unsupportedLocale();
    const ids = [...new Set(input.items.map((item) => item.mediaId))];
    const owned = await tx.mediaAsset.count({
      where: { id: { in: ids }, organizationId },
    });
    if (owned !== ids.length) throw CatalogErrors.unknownMedia();
  }

  private record(
    tx: Prisma.TransactionClient,
    actorId: string,
    organizationId: string | null,
    action: string,
    storyId: string,
    previous: PublicationStatus | null,
    next: PublicationStatus,
  ): Promise<void> {
    return this.audit.record(tx, {
      actor: { type: 'user', userId: actorId },
      action,
      targetType: 'story',
      targetId: storyId,
      previousState: previous === null ? undefined : { status: previous },
      newState: { status: next },
      metadata: { organizationId },
    });
  }
}

/** An organization story targets one of its own activities; a platform story any activity or category. */
export async function assertTarget(
  tx: Prisma.TransactionClient,
  organizationId: string | null,
  target: PlatformStoryTarget,
): Promise<void> {
  if ((target.activityId === undefined) === (target.categoryId === undefined)) {
    throw CatalogErrors.invalidTarget();
  }
  if (target.activityId !== undefined) {
    const activity = await tx.activity.findFirst({
      where: { id: target.activityId, ...(organizationId ? { organizationId } : {}) },
      select: { id: true },
    });
    if (!activity) throw CatalogErrors.notFound();
  } else if (!(await tx.activityCategory.findUnique({ where: { id: target.categoryId! } }))) {
    throw CatalogErrors.unknownCategory();
  }
}

function scalars(input: StoryContentInput) {
  return {
    sortOrder: input.sortOrder,
    startsAt: input.startsAt ?? null,
    endsAt: input.endsAt ?? null,
  };
}

function itemRows(items: readonly StoryItemInput[]) {
  return items.map((item, position) => ({
    position,
    mediaAssetId: item.mediaId,
    durationMs: item.durationMs,
    status: item.status,
    startsAt: item.startsAt ?? null,
    endsAt: item.endsAt ?? null,
  }));
}

function toView(row: Row): StoryView {
  return {
    id: row.id,
    ...(row.organizationId ? { organizationId: row.organizationId } : {}),
    ...(row.activityId ? { activityId: row.activityId } : {}),
    ...(row.categoryId ? { categoryId: row.categoryId } : {}),
    status: row.status,
    sortOrder: row.sortOrder,
    ...(row.startsAt ? { startsAt: row.startsAt } : {}),
    ...(row.endsAt ? { endsAt: row.endsAt } : {}),
    localizations: [...row.localizations]
      .sort((a, b) => (a.locale < b.locale ? -1 : 1))
      .map(({ locale, title }) => ({ locale, title })),
    items: row.items.map((item) => ({
      id: item.id,
      position: item.position,
      status: item.status,
      durationMs: item.durationMs,
      ...(item.startsAt ? { startsAt: item.startsAt } : {}),
      ...(item.endsAt ? { endsAt: item.endsAt } : {}),
      media: toMediaAssetView(item.mediaAsset),
    })),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

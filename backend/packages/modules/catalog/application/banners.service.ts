import { Injectable } from '@nestjs/common';
import { AuditService } from '../../audit';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import type { Page, PageQuery } from '../../../shared/src/http/pagination';
import { pageArgs, toPage } from '../../../shared/src/http/pagination';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import { CatalogErrors } from '../domain/activity-rules';
import { assertWindow } from '../domain/media-rules';
import type { PublicationStatus, StoryAction } from '../domain/story-rules';
import { storyTransition } from '../domain/story-rules';
import type { MediaAssetView } from './media-views';
import { toMediaAssetView } from './media-views';
import type { PlatformStoryTarget } from './stories.service';
import { assertTarget } from './stories.service';

export interface BannerInput extends PlatformStoryTarget {
  mediaId: string;
  localizations: { locale: string; title?: string; subtitle?: string; ctaLabel?: string }[];
  sortOrder?: number;
  startsAt?: Date;
  endsAt?: Date;
}

export interface BannerView {
  id: string;
  status: PublicationStatus;
  activityId?: string;
  categoryId?: string;
  sortOrder: number;
  startsAt?: Date;
  endsAt?: Date;
  localizations: { locale: string; title?: string; subtitle?: string; ctaLabel?: string }[];
  media: MediaAssetView;
  createdAt: Date;
  updatedAt: Date;
}

const INCLUDE = { localizations: true, mediaAsset: true } as const;

type Row = Prisma.BannerGetPayload<{ include: typeof INCLUDE }>;

const AUDIT: Record<StoryAction, string> = {
  publish: 'banner.published',
  unpublish: 'banner.unpublished',
};

/**
 * Platform home banners. Banners belong to the platform only, with platform-owned media. The
 * caller holds `promotions.manage` (checked by the route). Edited in place; what customers see is
 * decided at read time by status, window and the target's visibility.
 */
@Injectable()
export class BannersService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  public async list(query: PageQuery): Promise<Page<BannerView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.banner.findMany({
      where: args.where,
      include: INCLUDE,
      take: args.take,
      orderBy: args.orderBy,
    });
    return toPage(rows, query, toView);
  }

  public async get(bannerId: string): Promise<BannerView> {
    const row = await this.prisma.banner.findUnique({ where: { id: bannerId }, include: INCLUDE });
    if (!row) throw CatalogErrors.notFound();
    return toView(row);
  }

  public create(actorId: string, input: BannerInput): Promise<BannerView> {
    return this.prisma.$transaction(async (tx) => {
      await this.validate(tx, input);
      const row = await tx.banner.create({
        data: { ...data(input), localizations: { create: input.localizations } },
        include: INCLUDE,
      });
      await this.record(tx, actorId, 'banner.created', row.id, null, row.status);
      return toView(row);
    });
  }

  public update(actorId: string, bannerId: string, input: BannerInput): Promise<BannerView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.lock(tx, bannerId);
      await this.validate(tx, input);
      await tx.bannerLocalization.deleteMany({ where: { bannerId } });
      const row = await tx.banner.update({
        where: { id: bannerId },
        data: { ...data(input), localizations: { create: input.localizations } },
        include: INCLUDE,
      });
      await this.record(tx, actorId, 'banner.updated', bannerId, current, row.status);
      return toView(row);
    });
  }

  public publish(actorId: string, bannerId: string): Promise<BannerView> {
    return this.changeStatus(actorId, bannerId, 'publish');
  }

  public unpublish(actorId: string, bannerId: string): Promise<BannerView> {
    return this.changeStatus(actorId, bannerId, 'unpublish');
  }

  /** Gives the listed banners `sortOrder` 0, 1, ... in list order, in one transaction. */
  public async reorder(actorId: string, ids: readonly string[]): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Locking in id order keeps two reorders of the same banners from deadlocking.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM banners WHERE id = ANY(${[...ids]}::uuid[]) ORDER BY id FOR UPDATE`;
      if (locked.length !== ids.length) throw CatalogErrors.notFound();
      for (const [sortOrder, id] of ids.entries()) {
        await tx.banner.update({ where: { id }, data: { sortOrder } });
        await this.audit.record(tx, {
          actor: { type: 'user', userId: actorId },
          action: 'banner.reordered',
          targetType: 'banner',
          targetId: id,
          newState: { sortOrder },
        });
      }
    });
  }

  private changeStatus(
    actorId: string,
    bannerId: string,
    action: StoryAction,
  ): Promise<BannerView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.lock(tx, bannerId);
      const status = storyTransition(current, action);
      const row = await tx.banner.update({
        where: { id: bannerId },
        data: { status },
        include: INCLUDE,
      });
      await this.record(tx, actorId, AUDIT[action], bannerId, current, status);
      return toView(row);
    });
  }

  private async lock(tx: Prisma.TransactionClient, bannerId: string): Promise<PublicationStatus> {
    const locked = await tx.$queryRaw<{ status: PublicationStatus }[]>`
      SELECT status FROM banners WHERE id = ${bannerId}::uuid FOR UPDATE`;
    if (locked.length === 0) throw CatalogErrors.notFound();
    return locked[0]!.status;
  }

  private async validate(tx: Prisma.TransactionClient, input: BannerInput): Promise<void> {
    assertWindow(input.startsAt, input.endsAt);
    await assertTarget(tx, null, input);
    const locales = new Set(input.localizations.map((entry) => entry.locale));
    if (locales.size !== input.localizations.length) throw CatalogErrors.unsupportedLocale();
    if (
      (await tx.catalogLocale.count({ where: { code: { in: [...locales] } } })) !== locales.size
    ) {
      throw CatalogErrors.unsupportedLocale();
    }
    const media = await tx.mediaAsset.count({
      where: { id: input.mediaId, organizationId: null },
    });
    if (media !== 1) throw CatalogErrors.unknownMedia();
  }

  private record(
    tx: Prisma.TransactionClient,
    actorId: string,
    action: string,
    bannerId: string,
    previous: PublicationStatus | null,
    next: PublicationStatus,
  ): Promise<void> {
    return this.audit.record(tx, {
      actor: { type: 'user', userId: actorId },
      action,
      targetType: 'banner',
      targetId: bannerId,
      previousState: previous === null ? undefined : { status: previous },
      newState: { status: next },
    });
  }
}

function data(input: BannerInput) {
  return {
    mediaAssetId: input.mediaId,
    activityId: input.activityId ?? null,
    categoryId: input.categoryId ?? null,
    sortOrder: input.sortOrder,
    startsAt: input.startsAt ?? null,
    endsAt: input.endsAt ?? null,
  };
}

function toView(row: Row): BannerView {
  return {
    id: row.id,
    status: row.status,
    ...(row.activityId ? { activityId: row.activityId } : {}),
    ...(row.categoryId ? { categoryId: row.categoryId } : {}),
    sortOrder: row.sortOrder,
    ...(row.startsAt ? { startsAt: row.startsAt } : {}),
    ...(row.endsAt ? { endsAt: row.endsAt } : {}),
    localizations: [...row.localizations]
      .sort((a, b) => (a.locale < b.locale ? -1 : 1))
      .map(({ locale, title, subtitle, ctaLabel }) => ({
        locale,
        ...(title ? { title } : {}),
        ...(subtitle ? { subtitle } : {}),
        ...(ctaLabel ? { ctaLabel } : {}),
      })),
    media: toMediaAssetView(row.mediaAsset),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

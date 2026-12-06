import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import type { Page, PageQuery } from '../../../shared/src/http/pagination';
import { DEFAULT_PAGE_SIZE } from '../../../shared/src/http/pagination';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import { CatalogErrors, resolveLocalization } from '../domain/activity-rules';
import type { CustomerMediaView } from './media-views';
import { toCustomerMedia } from './media-views';
import { decodeKey, encodeKey, inWindow, keyAfter, keyBefore, TARGET_VISIBLE } from './visibility';

export interface PromotionTargetView {
  type: 'Activity' | 'Category';
  /** The activity or category id. */
  id: string;
  /** The category code, usable as the discovery `category` filter. */
  code?: string;
}

export interface CustomerStoryView {
  id: string;
  title?: string;
  locale?: string;
  target: PromotionTargetView;
  items: { id: string; position: number; durationMs: number; media: CustomerMediaView }[];
  /** Neighbours in the story order; present on the detail only. */
  previousStoryId?: string;
  nextStoryId?: string;
}

export interface CustomerBannerView {
  id: string;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  locale?: string;
  media: CustomerMediaView;
  target: PromotionTargetView;
}

const storyItemsNow = (now: Date): Prisma.StoryItemWhereInput => ({
  status: 'Published',
  AND: inWindow(now) as Prisma.StoryItemWhereInput[],
});

const storyInclude = (now: Date) =>
  ({
    localizations: true,
    category: { select: { id: true, code: true } },
    items: {
      where: storyItemsNow(now),
      orderBy: { position: 'asc' },
      include: { mediaAsset: true },
    },
  }) satisfies Prisma.StoryInclude;

const BANNER_INCLUDE = {
  localizations: true,
  mediaAsset: true,
  category: { select: { id: true, code: true } },
} as const;

/**
 * Customer home feed: stories and banners, public and read-only, in editorial order
 * (`sortOrder`, then `id`) rather than newest first. A story or banner is returned only while it
 * is Published, inside its window, and its target (a visible activity or an Active category) is
 * still reachable. A story also needs at least one item that is visible now, and returns only those.
 */
@Injectable()
export class HomeFeedService {
  public constructor(private readonly prisma: PrismaService) {}

  public async listStories(
    query: PageQuery,
    languages: readonly string[],
  ): Promise<Page<CustomerStoryView>> {
    const now = new Date();
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;
    const filters: Prisma.StoryWhereInput[] = [storyVisible(now)];
    if (query.cursor) filters.push(keyAfter(...decodeKey(query.cursor)));
    const rows = await this.prisma.story.findMany({
      where: { AND: filters },
      include: storyInclude(now),
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      take: limit + 1,
    });
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return {
      items: items.map((row) => toStory(row, languages)),
      nextCursor: rows.length > limit && last ? encodeKey(last.sortOrder, last.id) : null,
    };
  }

  public async getStory(storyId: string, languages: readonly string[]): Promise<CustomerStoryView> {
    const now = new Date();
    const visible = storyVisible(now);
    const row = await this.prisma.story.findFirst({
      where: { AND: [{ id: storyId }, visible] },
      include: storyInclude(now),
    });
    if (!row) throw CatalogErrors.notFound();
    const [previous, next] = await Promise.all([
      this.prisma.story.findFirst({
        where: { AND: [visible, keyBefore(row.sortOrder, row.id)] },
        orderBy: [{ sortOrder: 'desc' }, { id: 'desc' }],
        select: { id: true },
      }),
      this.prisma.story.findFirst({
        where: { AND: [visible, keyAfter(row.sortOrder, row.id)] },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: { id: true },
      }),
    ]);
    return {
      ...toStory(row, languages),
      ...(previous ? { previousStoryId: previous.id } : {}),
      ...(next ? { nextStoryId: next.id } : {}),
    };
  }

  public async listBanners(
    query: PageQuery,
    languages: readonly string[],
  ): Promise<Page<CustomerBannerView>> {
    const now = new Date();
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;
    const filters: Prisma.BannerWhereInput[] = [
      { status: 'Published', AND: inWindow(now) as Prisma.BannerWhereInput[] },
      TARGET_VISIBLE,
    ];
    if (query.cursor) filters.push(keyAfter(...decodeKey(query.cursor)));
    const rows = await this.prisma.banner.findMany({
      where: { AND: filters },
      include: BANNER_INCLUDE,
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      take: limit + 1,
    });
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return {
      items: items.map((row) => {
        const content = resolveLocalization(row.localizations, languages);
        return {
          id: row.id,
          ...(content?.title ? { title: content.title } : {}),
          ...(content?.subtitle ? { subtitle: content.subtitle } : {}),
          ...(content?.ctaLabel ? { ctaLabel: content.ctaLabel } : {}),
          ...(content ? { locale: content.locale } : {}),
          media: toCustomerMedia(row.mediaAsset),
          target: toTarget(row),
        };
      }),
      nextCursor: rows.length > limit && last ? encodeKey(last.sortOrder, last.id) : null,
    };
  }
}

function storyVisible(now: Date): Prisma.StoryWhereInput {
  return {
    status: 'Published',
    AND: [...(inWindow(now) as Prisma.StoryWhereInput[]), TARGET_VISIBLE],
    items: { some: storyItemsNow(now) },
  };
}

function toTarget(row: {
  activityId: string | null;
  category: { id: string; code: string } | null;
}): PromotionTargetView {
  return row.category
    ? { type: 'Category', id: row.category.id, code: row.category.code }
    : { type: 'Activity', id: row.activityId! };
}

function toStory(
  row: Prisma.StoryGetPayload<{ include: ReturnType<typeof storyInclude> }>,
  languages: readonly string[],
): CustomerStoryView {
  const content = resolveLocalization(row.localizations, languages);
  return {
    id: row.id,
    ...(content ? { title: content.title, locale: content.locale } : {}),
    target: toTarget(row),
    items: row.items.map((item) => ({
      id: item.id,
      position: item.position,
      durationMs: item.durationMs,
      media: toCustomerMedia(item.mediaAsset),
    })),
  };
}

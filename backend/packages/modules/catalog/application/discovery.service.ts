import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import type { Page } from '../../../shared/src/http/pagination';
import { DEFAULT_PAGE_SIZE } from '../../../shared/src/http/pagination';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type { CustomerMediaView } from './media-views';
import { toCustomerMedia } from './media-views';
import { VISIBLE } from './visibility';
import { CatalogErrors, localizedName, resolveLocalization } from '../domain/activity-rules';

export type DiscoverySort = 'newest' | 'oldest';

export interface DiscoveryQuery {
  limit?: number;
  cursor?: string;
  category?: string;
  city?: string;
  q?: string;
  sort?: DiscoverySort;
}

export interface CustomerCategoryView {
  id: string;
  code: string;
  name: string;
}

export interface CustomerActivityView {
  id: string;
  title: string;
  description?: string;
  locale: string;
  primaryCategory?: CustomerCategoryView;
  secondaryCategories: CustomerCategoryView[];
  location?: {
    name: string;
    country: string;
    city: string;
    area?: string;
    addressLine?: string;
    latitude?: number;
    longitude?: number;
  };
  provider: { id: string; name: string };
  cover?: CustomerMediaView;
  /** The whole gallery in display order; present on the detail only. */
  media?: CustomerMediaView[];
  publishedAt: Date;
}

const GALLERY = { orderBy: { position: 'asc' }, include: { mediaAsset: true } } as const;

const PUBLISHED_VERSION = {
  localizations: true,
  branch: true,
  media: GALLERY,
  categories: {
    include: {
      category: {
        select: { id: true, code: true, translations: { select: { locale: true, name: true } } },
      },
    },
  },
} as const;

const INCLUDE = {
  organization: { select: { id: true, name: true } },
  publishedVersion: { include: PUBLISHED_VERSION },
} as const;

const LIST_INCLUDE = {
  organization: INCLUDE.organization,
  publishedVersion: {
    include: { ...PUBLISHED_VERSION, media: { ...GALLERY, where: { isCover: true } } },
  },
} as const;

/**
 * Customer discovery: read-only, public. An activity is visible only while it is Published and its
 * organization is Approved, and only through the version pinned at publication, so later draft
 * edits never reach customers. Anything else is indistinguishable from a missing activity.
 */
@Injectable()
export class DiscoveryService {
  public constructor(private readonly prisma: PrismaService) {}

  public async list(
    query: DiscoveryQuery,
    languages: readonly string[],
  ): Promise<Page<CustomerActivityView>> {
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;
    const asc = query.sort === 'oldest';
    const filters: Prisma.ActivityWhereInput[] = [VISIBLE];
    if (query.category) {
      filters.push({
        publishedVersion: { categories: { some: { category: { code: query.category } } } },
      });
    }
    if (query.city) {
      filters.push({
        publishedVersion: { branch: { city: { equals: query.city, mode: 'insensitive' } } },
      });
    }
    if (query.q) {
      filters.push({
        publishedVersion: {
          localizations: { some: { title: { contains: query.q, mode: 'insensitive' } } },
        },
      });
    }
    if (query.cursor) {
      const [time, id] = decode(query.cursor);
      const op = asc ? 'gt' : 'lt';
      filters.push({
        OR: [{ publishedAt: { [op]: time } }, { publishedAt: time, id: { [op]: id } }],
      });
    }
    const rows = await this.prisma.activity.findMany({
      where: { AND: filters },
      include: LIST_INCLUDE,
      orderBy: [{ publishedAt: asc ? 'asc' : 'desc' }, { id: asc ? 'asc' : 'desc' }],
      take: limit + 1,
    });
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return {
      items: items.map((row) => toView(row, languages, false)),
      nextCursor:
        rows.length > limit && last?.publishedAt
          ? Buffer.from(JSON.stringify([last.publishedAt.toISOString(), last.id])).toString(
              'base64url',
            )
          : null,
    };
  }

  public async get(
    activityId: string,
    languages: readonly string[],
  ): Promise<CustomerActivityView> {
    const row = await this.prisma.activity.findFirst({
      where: { id: activityId, ...VISIBLE },
      include: INCLUDE,
    });
    if (!row) throw CatalogErrors.notFound();
    return toView(row, languages, true);
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function decode(cursor: string): [Date, string] {
  try {
    const value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as unknown;
    const [time, id] = Array.isArray(value) ? value : [];
    const date = new Date(typeof time === 'string' ? time : NaN);
    if (typeof id === 'string' && UUID.test(id) && !Number.isNaN(date.getTime())) {
      return [date, id];
    }
  } catch {
    // fall through
  }
  throw CatalogErrors.invalidCursor();
}

// Unreachable while `en` is required for publication: a published version always holds it.
const UNDETERMINED_LOCALE = 'und';

type Row = Prisma.ActivityGetPayload<{ include: typeof INCLUDE }>;

function toView(
  row: Row,
  languages: readonly string[],
  withGallery: boolean,
): CustomerActivityView {
  const version = row.publishedVersion!;
  const content = resolveLocalization(version.localizations, languages);
  const category = (entry: (typeof version.categories)[number]): CustomerCategoryView => ({
    id: entry.category.id,
    code: entry.category.code,
    name: localizedName(entry.category.code, entry.category.translations, languages).name,
  });
  const primary = version.categories.find((entry) => entry.role === 'Primary');
  const branch = version.branch;
  const cover = version.media.find((entry) => entry.isCover);
  return {
    id: row.id,
    title: content?.title ?? row.id,
    ...(content?.description ? { description: content.description } : {}),
    locale: content?.locale ?? UNDETERMINED_LOCALE,
    ...(primary ? { primaryCategory: category(primary) } : {}),
    secondaryCategories: version.categories
      .filter((entry) => entry.role === 'Secondary')
      .map(category)
      .sort((a, b) => (a.code < b.code ? -1 : 1)),
    ...(branch
      ? {
          location: {
            name: branch.name,
            country: branch.country,
            city: branch.city,
            ...(branch.area === null ? {} : { area: branch.area }),
            ...(branch.addressLine === null ? {} : { addressLine: branch.addressLine }),
            ...(branch.latitude === null ? {} : { latitude: branch.latitude }),
            ...(branch.longitude === null ? {} : { longitude: branch.longitude }),
          },
        }
      : {}),
    provider: row.organization,
    ...(cover ? { cover: toCustomerMedia(cover.mediaAsset) } : {}),
    ...(withGallery
      ? { media: version.media.map((entry) => toCustomerMedia(entry.mediaAsset)) }
      : {}),
    publishedAt: row.publishedAt!,
  };
}

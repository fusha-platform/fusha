import type { Prisma } from '../../../shared/src/generated/prisma/client';
import { CatalogErrors } from '../domain/activity-rules';

/** An activity customers can see: Published, of an Approved organization, with a pinned version. */
export const VISIBLE = {
  status: 'Published',
  publishedVersionId: { not: null },
  organization: { status: 'Approved' },
} satisfies Prisma.ActivityWhereInput;

/** Rows whose optional window contains `now`. */
export function inWindow(now: Date): Prisma.StoryWhereInput[] {
  return [
    { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
    { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
  ];
}

/** A promotional target customers can still reach: a visible activity or an Active category. */
export const TARGET_VISIBLE = {
  OR: [{ activity: VISIBLE }, { category: { status: 'Active' } }],
} satisfies Prisma.StoryWhereInput & Prisma.BannerWhereInput;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Opaque position of an editorially ordered list: `(sortOrder, id)`, ascending. */
export function encodeKey(sortOrder: number, id: string): string {
  return Buffer.from(JSON.stringify([sortOrder, id])).toString('base64url');
}

export function decodeKey(cursor: string): [number, string] {
  try {
    const value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as unknown;
    const [order, id] = Array.isArray(value) ? value : [];
    if (Number.isSafeInteger(order) && typeof id === 'string' && UUID.test(id)) {
      return [order as number, id];
    }
  } catch {
    // fall through
  }
  throw CatalogErrors.invalidCursor();
}

export const keyAfter = (sortOrder: number, id: string) => ({
  OR: [{ sortOrder: { gt: sortOrder } }, { sortOrder, id: { gt: id } }],
});

export const keyBefore = (sortOrder: number, id: string) => ({
  OR: [{ sortOrder: { lt: sortOrder } }, { sortOrder, id: { lt: id } }],
});

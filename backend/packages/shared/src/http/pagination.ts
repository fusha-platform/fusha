import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ApplicationError } from '../kernel/application-error';

/**
 * Cursor pagination for list endpoints (API-08 interim rule, register §7): newest first, ordered
 * by (createdAt, id), opaque cursor, at most 100 items per page. The cursor only positions the
 * page; the query that uses it still applies the caller's authorization scope.
 */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export class PageQuery {
  @ApiPropertyOptional({ minimum: 1, maximum: MAX_PAGE_SIZE, default: DEFAULT_PAGE_SIZE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit?: number;

  @ApiPropertyOptional({ description: 'Opaque cursor from `nextCursor` of the previous page.' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

interface Position {
  createdAt: Date;
  id: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function decode(cursor: string): Position {
  try {
    const value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as unknown;
    const [time, id] = Array.isArray(value) ? value : [];
    const createdAt = new Date(typeof time === 'string' ? time : NaN);
    if (typeof id === 'string' && UUID.test(id) && !Number.isNaN(createdAt.getTime())) {
      return { createdAt, id };
    }
  } catch {
    // fall through
  }
  throw new ApplicationError({
    code: 'invalid_cursor',
    category: 'request',
    message: 'The pagination cursor is invalid.',
  });
}

/** Prisma `take`, `where` and `orderBy` for one page. Merge `where` with the scope filter (AND). */
export function pageArgs(query: PageQuery): {
  take: number;
  where: object;
  orderBy: { createdAt?: 'desc'; id?: 'desc' }[];
} {
  const position = query.cursor ? decode(query.cursor) : undefined;
  return {
    take: (query.limit ?? DEFAULT_PAGE_SIZE) + 1,
    where: position
      ? {
          OR: [
            { createdAt: { lt: position.createdAt } },
            { createdAt: position.createdAt, id: { lt: position.id } },
          ],
        }
      : {},
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  };
}

/** Builds the page from rows fetched with `pageArgs` (one extra row signals a next page). */
export function toPage<R extends Position, T>(
  rows: R[],
  query: PageQuery,
  map: (row: R) => T,
): Page<T> {
  const limit = query.limit ?? DEFAULT_PAGE_SIZE;
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return {
    items: items.map(map),
    nextCursor:
      rows.length > limit && last
        ? Buffer.from(JSON.stringify([last.createdAt.toISOString(), last.id])).toString('base64url')
        : null,
  };
}

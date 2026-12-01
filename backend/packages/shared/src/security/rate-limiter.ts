import { Injectable } from '@nestjs/common';
import { ApplicationError } from '../kernel/application-error';
import { PrismaService } from '../persistence/prisma.service';

/**
 * Fixed-window rate limiting in PostgreSQL (no Redis, P0-OD-04). One atomic upsert per attempt;
 * every application instance shares the counters. Used where an attacker could guess a short
 * secret (MFA codes) or abuse a costly operation (enrollment).
 */
@Injectable()
export class RateLimiter {
  public constructor(private readonly prisma: PrismaService) {}

  /** Counts one attempt for `key`; throws 429 `rate_limited` once `limit` is exceeded in the window. */
  public async consume(key: string, limit: number, windowSeconds: number): Promise<void> {
    const rows = await this.prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO rate_limit_counters (key, window_start, count)
      VALUES (${key}, to_timestamp(floor(extract(epoch FROM now()) / ${windowSeconds}) * ${windowSeconds}), 1)
      ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limit_counters.count + 1
      RETURNING count`;
    // Old windows of this key are no longer needed.
    await this.prisma.$executeRaw`
      DELETE FROM rate_limit_counters
      WHERE key = ${key} AND window_start < now() - make_interval(secs => ${windowSeconds * 2})`;
    if ((rows[0]?.count ?? 0) > limit) {
      throw new ApplicationError({
        code: 'rate_limited',
        category: 'rate_limited',
        message: 'Too many attempts. Try again later.',
        retryable: true,
      });
    }
  }
}

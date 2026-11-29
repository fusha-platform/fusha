import type { OnModuleDestroy } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Environment } from '../../config/environment';
import { PrismaClient } from '../../generated/prisma/client';

/**
 * The process-wide Prisma client (PostgreSQL through the pg driver adapter).
 *
 * Connections open lazily, so the HTTP process starts even while the database is down.
 * Readiness reports the database state.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  public constructor(config: ConfigService<Environment, true>) {
    super({
      adapter: new PrismaPg({ connectionString: config.get('DATABASE_URL', { infer: true }) }),
    });
  }

  public async isReachable(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  public async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

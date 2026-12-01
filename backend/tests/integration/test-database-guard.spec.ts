import type { ConfigService } from '@nestjs/config';
import { Client } from 'pg';
import type { Environment } from '../../packages/shared/src/config/environment';
import { PrismaService } from '../../packages/shared/src/persistence/prisma.service';
import { RESET_TABLES, resetIdentityTables } from './support';

/**
 * The pre-TRUNCATE guard against live databases that are not the validated target: disposable
 * databases created and dropped here, on the test server only. Each holds one row in every table
 * the reset truncates, so any destructive statement that slipped through would be visible.
 */
describe('Integration database guard (integration)', () => {
  const target = process.env.DATABASE_URL!;
  const run = `${process.pid}_${Date.now()}`;
  const probes = [`fusha_guard_probe_${run}`, `fusha_guard_probe_${run}_test`];
  const urlOf = (name: string): string => {
    const url = new URL(target);
    url.pathname = `/${name}`;
    return url.toString();
  };
  const withClient = async <T>(url: string, use: (client: Client) => Promise<T>): Promise<T> => {
    const client = new Client({ connectionString: url });
    await client.connect();
    try {
      return await use(client);
    } finally {
      await client.end();
    }
  };

  beforeAll(async () => {
    for (const name of probes) {
      await withClient(target, (admin) => admin.query(`CREATE DATABASE "${name}"`));
      await withClient(urlOf(name), async (probe) => {
        for (const table of RESET_TABLES) {
          await probe.query(`CREATE TABLE ${table} (id int); INSERT INTO ${table} VALUES (1)`);
        }
      });
    }
  });

  afterAll(async () => {
    await withClient(target, async (admin) => {
      for (const name of probes)
        await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    });
  });

  it.each(probes)('refuses %s before any destructive SQL runs', async (name) => {
    const prisma = new PrismaService({ get: () => urlOf(name) } as unknown as ConfigService<
      Environment,
      true
    >);
    try {
      await expect(resetIdentityTables(prisma)).rejects.toThrow(
        `Refusing to truncate tables in "${name}"`,
      );
    } finally {
      await prisma.$disconnect();
    }
    await withClient(urlOf(name), async (probe) => {
      for (const table of RESET_TABLES) {
        const { rows } = await probe.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM ${table}`,
        );
        expect(rows[0]?.n).toBe(1);
      }
    });
  });
});

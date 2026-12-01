import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'dotenv';
import type { PrismaService } from '../../packages/shared/src/persistence/prisma.service';

const SUFFIX = '_test';

/** The database name of a PostgreSQL URL; undefined when the URL is not a usable one. */
const databaseName = (url: string): string | undefined => {
  try {
    const { protocol, pathname } = new URL(url);
    const name = decodeURIComponent(pathname.replace(/^\//, ''));
    return /^postgres(ql)?:$/.test(protocol) && name ? name : undefined;
  } catch {
    return undefined;
  }
};

/**
 * The only database integration tests may migrate and truncate. TEST_DATABASE_URL and
 * DATABASE_URL are resolved as the backend resolves them (environment first, else backend/.env).
 * The run stops before any connection unless TEST_DATABASE_URL is a valid PostgreSQL URL whose
 * database ends in `_test` and is neither the effective DATABASE_URL nor the one in backend/.env.
 */
export function testDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
  envFile = join(__dirname, '../../.env'),
): string {
  const dotEnv = existsSync(envFile) ? parse(readFileSync(envFile)) : {};
  const refuse = (reason: string): never => {
    throw new Error(
      `Integration tests refused to run: ${reason} They migrate and truncate their database, so ` +
        `set TEST_DATABASE_URL to a dedicated, disposable database whose name ends in "${SUFFIX}" ` +
        '(backend/README.md, "Integration tests").',
    );
  };
  const url = env.TEST_DATABASE_URL || dotEnv.TEST_DATABASE_URL;
  if (!url) return refuse('TEST_DATABASE_URL is not set.');
  const name = databaseName(url);
  if (!name) return refuse('TEST_DATABASE_URL is not a postgresql:// URL with a database name.');
  if (!name.endsWith(SUFFIX)) return refuse(`database "${name}" does not end in "${SUFFIX}".`);
  // Both, so a shell override of DATABASE_URL never unlocks the database named in backend/.env.
  for (const development of [env.DATABASE_URL, dotEnv.DATABASE_URL]) {
    if (!development) continue;
    const developmentName = databaseName(development);
    if (!developmentName) return refuse('DATABASE_URL cannot be parsed, so it cannot be compared.');
    if (developmentName === name)
      return refuse(`database "${name}" is the development DATABASE_URL.`);
  }
  return url;
}

let target: string | undefined;

/**
 * Runs first in every integration test process (jest setupFiles): validates the target against
 * the environment the process started with, then makes it the DATABASE_URL that ConfigModule, and
 * so Prisma, read. Jest gives each test file its own copy of process.env.
 */
export function useTestDatabase(): string {
  target = testDatabaseUrl();
  process.env.DATABASE_URL = target;
  return target;
}

/** Last check before wiping tables: the live connection must be the validated test database. */
export async function assertTestDatabase(prisma: PrismaService): Promise<void> {
  const expected = target && databaseName(target);
  const [row] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database()::text AS name`;
  if (!expected || process.env.DATABASE_URL !== target || row?.name !== expected) {
    throw new Error(
      `Refusing to truncate tables in "${row?.name}": it is not the validated test database ` +
        `"${expected ?? '(none)'}".`,
    );
  }
}

import type { ConfigService } from '@nestjs/config';
import type { Environment } from '../../packages/shared/src/config/environment';
import { validateEnvironment } from '../../packages/shared/src/config/environment';
import { PrismaService } from '../../packages/shared/src/persistence/prisma.service';

/** Requires PostgreSQL from backend/docker/compose.yaml (or CI service) at DATABASE_URL. */
describe('PostgreSQL connectivity (integration)', () => {
  const environment = validateEnvironment(process.env);
  const config = { get: (key: keyof Environment) => environment[key] } as unknown as ConfigService<
    Environment,
    true
  >;
  const prisma = new PrismaService(config);

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('reaches the database through Prisma and the pg adapter', async () => {
    await expect(prisma.isReachable()).resolves.toBe(true);
  });

  it('runs on a supported PostgreSQL major version', async () => {
    const rows = await prisma.$queryRaw<{ server_version_num: string }[]>`SHOW server_version_num`;
    expect(Number(rows[0]?.server_version_num)).toBeGreaterThanOrEqual(180000);
  });
});

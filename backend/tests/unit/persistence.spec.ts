import { Test } from '@nestjs/testing';
import { ServerModule } from '../../apps/server/src/server.module';
import { HealthController } from '../../packages/shared/src/health/health.controller';
import { PrismaService } from '../../packages/shared/src/persistence/prisma.service';

/**
 * PrismaClient lifecycle. The client is a singleton per application process, owned by the Nest
 * container (PersistenceModule), not a module-level or globalThis instance. Each test container
 * therefore gets its own client, which keeps tests isolated. Connections open lazily, so no
 * database is needed here.
 */
describe('PrismaService lifecycle', () => {
  it('resolves one shared instance per application container (the whole backend process)', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [ServerModule] }).compile();
    const fromContainer = moduleRef.get(PrismaService, { strict: false });
    const injected = (
      moduleRef.get(HealthController, { strict: false }) as unknown as {
        prisma: PrismaService;
      }
    ).prisma;

    expect(injected).toBe(fromContainer);
    expect(moduleRef.get(PrismaService, { strict: false })).toBe(fromContainer);
    await moduleRef.close();
  });

  it('gives separate containers separate instances (no process-global client)', async () => {
    const first = await Test.createTestingModule({ imports: [ServerModule] }).compile();
    const second = await Test.createTestingModule({ imports: [ServerModule] }).compile();

    expect(first.get(PrismaService, { strict: false })).not.toBe(
      second.get(PrismaService, { strict: false }),
    );
    await Promise.all([first.close(), second.close()]);
  });

  it('disconnects when the application shuts down', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [ServerModule] }).compile();
    const prisma = moduleRef.get(PrismaService, { strict: false });
    const disconnect = jest.spyOn(prisma, '$disconnect');

    await moduleRef.close();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});

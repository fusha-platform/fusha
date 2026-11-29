import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ServerModule } from '../../apps/server/src/server.module';
import {
  configureApplication,
  registerFallbackNotFound,
} from '../../packages/shared/src/platform/app.setup';
import { validateEnvironment } from '../../packages/shared/src/config/environment';
import { PrismaService } from '../../packages/shared/src/persistence/prisma.service';

export type FakePrisma = {
  isReachable: jest.Mock<Promise<boolean>, []>;
  onModuleDestroy: jest.Mock;
};

/**
 * Builds the real backend process (ServerModule, same HTTP setup as apps/server/src/main.ts)
 * with the database replaced by a fake.
 */
export async function createTestApp(
  extraControllers: Type<unknown>[] = [],
): Promise<{ app: INestApplication; prisma: FakePrisma }> {
  const prisma: FakePrisma = {
    isReachable: jest.fn<Promise<boolean>, []>().mockResolvedValue(true),
    onModuleDestroy: jest.fn(),
  };
  const moduleRef = await Test.createTestingModule({
    imports: [ServerModule],
    controllers: extraControllers,
  })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();

  const app = moduleRef.createNestApplication();
  configureApplication(app, validateEnvironment(process.env));
  await app.init();
  registerFallbackNotFound(app);
  return { app, prisma };
}

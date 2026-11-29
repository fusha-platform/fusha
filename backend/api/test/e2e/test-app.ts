import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApplication, registerFallbackNotFound } from '../../src/app.setup';
import { validateEnvironment } from '../../src/config/environment';
import { PrismaService } from '../../src/shared/persistence/prisma.service';

export type FakePrisma = {
  isReachable: jest.Mock<Promise<boolean>, []>;
  onModuleDestroy: jest.Mock;
};

/** Builds the real application (same HTTP setup as main.ts) with the database replaced by a fake. */
export async function createTestApp(
  extraControllers: Type<unknown>[] = [],
): Promise<{ app: INestApplication; prisma: FakePrisma }> {
  const prisma: FakePrisma = {
    isReachable: jest.fn<Promise<boolean>, []>().mockResolvedValue(true),
    onModuleDestroy: jest.fn(),
  };
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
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

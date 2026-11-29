import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CustomerApiModule } from '../../apps/customer_api/src/customer-api.module';
import { ManagementApiModule } from '../../apps/management_api/src/management-api.module';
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

/** The API applications of the modular monolith. Shared foundation tests run against each one. */
export const API_APPLICATIONS: ReadonlyArray<{ name: string; rootModule: Type<unknown> }> = [
  { name: 'customer_api', rootModule: CustomerApiModule },
  { name: 'management_api', rootModule: ManagementApiModule },
];

/** Builds a real API application (same HTTP setup as its main.ts) with the database replaced by a fake. */
export async function createTestApp(
  rootModule: Type<unknown>,
  extraControllers: Type<unknown>[] = [],
): Promise<{ app: INestApplication; prisma: FakePrisma }> {
  const prisma: FakePrisma = {
    isReachable: jest.fn<Promise<boolean>, []>().mockResolvedValue(true),
    onModuleDestroy: jest.fn(),
  };
  const moduleRef = await Test.createTestingModule({
    imports: [rootModule],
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

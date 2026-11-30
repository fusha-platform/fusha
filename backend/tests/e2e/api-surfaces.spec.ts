import 'reflect-metadata';
import type { INestApplication, Type } from '@nestjs/common';
import { Controller, Get } from '@nestjs/common';
import request from 'supertest';
import { CustomerApiModule } from '../../apps/customer_api/src/customer-api.module';
import { ManagementApiModule } from '../../apps/management_api/src/management-api.module';
import { PlatformAdminApiModule } from '../../apps/management_api/src/platform_admin/platform-admin-api.module';
import { ProviderApiModule } from '../../apps/management_api/src/provider/provider-api.module';
import { API_SURFACES } from '../../apps/server/src/api-surfaces';
import { Public } from '../../packages/shared/src/auth/public.decorator';
import { buildOpenApiDocument } from '../../packages/shared/src/platform/app.setup';
import { createTestApp } from './test-app';

/**
 * Route separation of the single backend process (ADR-0006). Test-only probe controllers are
 * attached to the real surface modules, so the real RouterModule wiring is exercised. Jest gives
 * every test file its own module registry, so the attachment does not leak into other suites.
 */
function probe(name: string): Type<unknown> {
  @Controller(`probe-${name}`)
  class Probe {
    @Public()
    @Get('public')
    public open(): { surface: string } {
      return { surface: name };
    }

    @Get('protected')
    public guarded(): { surface: string } {
      return { surface: name };
    }
  }
  return Probe;
}

const PROBES: ReadonlyArray<{ module: Type<unknown>; name: string; prefix: string }> = [
  { module: CustomerApiModule, name: 'customer', prefix: '/api/v1/customer' },
  { module: ManagementApiModule, name: 'management', prefix: '/api/v1/management' },
  { module: ProviderApiModule, name: 'provider', prefix: '/api/v1/management/providers' },
  { module: PlatformAdminApiModule, name: 'admin', prefix: '/api/v1/management/admin' },
];

describe('API surfaces (one process, separate route trees)', () => {
  let app: INestApplication;
  const original = new Map<Type<unknown>, unknown>();

  beforeAll(async () => {
    for (const { module, name } of PROBES) {
      original.set(module, Reflect.getMetadata('controllers', module));
      Reflect.defineMetadata('controllers', [probe(name)], module);
    }
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
    for (const [module, controllers] of original) {
      Reflect.defineMetadata('controllers', controllers, module);
    }
  });

  it.each(PROBES)('serves $name routes under $prefix', async ({ name, prefix }) => {
    await request(app.getHttpServer())
      .get(`${prefix}/probe-${name}/public`)
      .expect(200, { surface: name });
  });

  it.each(PROBES)('keeps $name routes fail-closed', async ({ name, prefix }) => {
    const response = await request(app.getHttpServer()).get(`${prefix}/probe-${name}/protected`);
    expect(response.status).toBe(401);
    expect(response.body.code).toBe('unauthenticated');
  });

  it.each(PROBES)('does not serve $name routes without their prefix', async ({ name }) => {
    const response = await request(app.getHttpServer()).get(`/api/v1/probe-${name}/public`);
    expect(response.status).toBe(404);
  });

  // Every route tree against every other prefix, including a sub-area route directly under
  // /api/v1/management and a management route under a sub-area prefix.
  const CROSSINGS = PROBES.flatMap((owner) =>
    PROBES.filter((other) => other.prefix !== owner.prefix).map((other) => ({
      name: owner.name,
      path: `${other.prefix}/probe-${owner.name}/public`,
    })),
  );

  it.each(CROSSINGS)('does not serve $name routes at $path', async ({ path }) => {
    const response = await request(app.getHttpServer()).get(path);
    expect(response.status).toBe(404);
  });

  it('documents each surface in its own OpenAPI document only', () => {
    const paths = (surface: string): string[] =>
      Object.keys(
        buildOpenApiDocument(
          app,
          API_SURFACES.find((s) => s.name === surface),
        ).paths,
      ).filter((path) => path.includes('/probe-'));

    expect(paths('customer').sort()).toEqual([
      '/api/v1/customer/probe-customer/protected',
      '/api/v1/customer/probe-customer/public',
    ]);
    expect(paths('management').sort()).toEqual([
      '/api/v1/management/admin/probe-admin/protected',
      '/api/v1/management/admin/probe-admin/public',
      '/api/v1/management/probe-management/protected',
      '/api/v1/management/probe-management/public',
      '/api/v1/management/providers/probe-provider/protected',
      '/api/v1/management/providers/probe-provider/public',
    ]);
  });
});

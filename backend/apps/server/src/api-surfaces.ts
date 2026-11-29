import type { Routes } from '@nestjs/core';
import { CustomerApiModule } from '../../customer_api/src/customer-api.module';
import { ManagementApiModule } from '../../management_api/src/management-api.module';
import { PlatformAdminApiModule } from '../../management_api/src/platform_admin/platform-admin-api.module';
import { ProviderApiModule } from '../../management_api/src/provider/provider-api.module';
import type { ApiSurface } from '../../../packages/shared/src/platform/app.setup';

/**
 * Route prefixes of the API surfaces (ADR-0006). With the global `api` prefix and URI version
 * `v1`, the paths are:
 *
 * - Customer API (Customer Mobile): `/api/v1/customer/...`
 * - Management API (Management Dashboard): `/api/v1/management/...`
 *   - Provider Dashboard routes: `/api/v1/management/providers/...`
 *   - Platform Admin Dashboard routes: `/api/v1/management/admin/...`
 *
 * The provider-context segments below `providers/` depend on the Organization mapping (A3) and
 * are not decided here.
 */
export const API_ROUTES: Routes = [
  { path: 'customer', module: CustomerApiModule },
  {
    path: 'management',
    module: ManagementApiModule,
    children: [
      { path: 'providers', module: ProviderApiModule },
      { path: 'admin', module: PlatformAdminApiModule },
    ],
  },
];

/** One OpenAPI document per surface, matching backend/contracts/openapi/v1/{customer,management}.yaml. */
export const API_SURFACES: readonly ApiSurface[] = [
  { name: 'customer', title: 'Fusha Customer API', modules: [CustomerApiModule] },
  {
    name: 'management',
    title: 'Fusha Management API',
    modules: [ManagementApiModule, ProviderApiModule, PlatformAdminApiModule],
  },
];

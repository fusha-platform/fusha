import { Module } from '@nestjs/common';
import { IdentityModule } from '../../../packages/modules/identity';
import { ManagementAuthController } from './auth/management-auth.controller';
import { ManagementCsrfGuard, RefreshCookie } from './auth/refresh-cookie';
import { PlatformAdminApiModule } from './platform_admin/platform-admin-api.module';
import { ProviderApiModule } from './provider/provider-api.module';

/**
 * Management API surface: the routes the Management Dashboard web application calls, under
 * `/api/v1/management` (apps/server/src/api-surfaces.ts). Contract:
 * backend/contracts/openapi/v1/management.yaml.
 *
 * The Provider Dashboard and the Platform Admin Dashboard are independent (ADR-0002), so their
 * routes live in separate modules with separate authorization boundaries:
 * - ProviderApiModule: `/api/v1/management/providers/...`
 * - PlatformAdminApiModule: `/api/v1/management/admin/...`
 * The two never import each other (ESLint). Routes shared by both dashboards, such as the
 * session, belong to this module itself.
 *
 * Authentication (frozen contract, management/paths/auth.yaml): the refresh token travels only as
 * the HttpOnly cookie, guarded by the CSRF header and exact Origin check (R-05, D-A1).
 */
@Module({
  imports: [IdentityModule, ProviderApiModule, PlatformAdminApiModule],
  controllers: [ManagementAuthController],
  providers: [RefreshCookie, ManagementCsrfGuard],
})
export class ManagementApiModule {}

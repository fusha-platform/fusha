import { Module } from '@nestjs/common';
import { ProvidersModule } from '../../../../packages/modules/providers';
import { OrganizationPermissionGuard } from './organization-permission.guard';
import { OrganizationsController } from './organizations.controller';

/**
 * Provider Dashboard routes of the Management API, under
 * `/api/v1/management/providers/{organizationId}` (AUTH-11, register §7).
 *
 * Authorization here is the caller's own Active membership in that organization plus the
 * permission its role holds; a selected context is a hint, never a grant. Never imports the
 * Platform Admin routes.
 */
@Module({
  imports: [ProvidersModule],
  controllers: [OrganizationsController],
  providers: [OrganizationPermissionGuard],
})
export class ProviderApiModule {}

import { Module } from '@nestjs/common';
import { CatalogModule } from '../../../../packages/modules/catalog';
import { ProvidersModule } from '../../../../packages/modules/providers';
import { ActivitiesController } from './activities.controller';
import { ActivityCategoriesController } from './activity-categories.controller';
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
  imports: [ProvidersModule, CatalogModule],
  controllers: [OrganizationsController, ActivitiesController, ActivityCategoriesController],
  providers: [OrganizationPermissionGuard],
})
export class ProviderApiModule {}

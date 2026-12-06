import { Module } from '@nestjs/common';
import { CatalogModule } from '../../../../packages/modules/catalog';
import { ProvidersModule } from '../../../../packages/modules/providers';
import { ActivitiesController } from './activities.controller';
import { ActivityCategoriesController } from './activity-categories.controller';
import { MediaController } from './media.controller';
import { OrganizationPermissionGuard } from './organization-permission.guard';
import { OrganizationsController } from './organizations.controller';
import { StoriesController } from './stories.controller';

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
  controllers: [
    OrganizationsController,
    ActivitiesController,
    ActivityCategoriesController,
    MediaController,
    StoriesController,
  ],
  providers: [OrganizationPermissionGuard],
})
export class ProviderApiModule {}

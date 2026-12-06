import { Module } from '@nestjs/common';
import { CatalogModule } from '../../../packages/modules/catalog';
import { IdentityModule } from '../../../packages/modules/identity';
import { ActivitiesController } from './activities.controller';
import { ActivityCategoriesController } from './activity-categories.controller';
import { CustomerAuthController } from './auth/customer-auth.controller';
import { HomeFeedController } from './home-feed.controller';

/**
 * Customer API surface: the routes Customer Mobile calls, under `/api/v1/customer`
 * (apps/server/src/api-surfaces.ts). Contract: backend/contracts/openapi/v1/customer.yaml.
 *
 * As business slices are approved, this module imports only the customer-facing presentation
 * (controllers and DTOs). Domain, application and persistence code lives in packages/modules
 * and is shared with the Management API; it is never duplicated here. Customer-specific
 * authentication and authorization requirements attach here, never in the Management API.
 */
@Module({
  imports: [CatalogModule, IdentityModule],
  controllers: [
    CustomerAuthController,
    ActivityCategoriesController,
    ActivitiesController,
    HomeFeedController,
  ],
})
export class CustomerApiModule {}

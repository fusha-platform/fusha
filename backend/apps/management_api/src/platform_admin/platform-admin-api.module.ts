import { Module } from '@nestjs/common';
import { CatalogModule } from '../../../../packages/modules/catalog';
import { IdentityModule } from '../../../../packages/modules/identity';
import { ProvidersModule } from '../../../../packages/modules/providers';
import { AccountsController } from './accounts.controller';
import { PlatformPermissionGuard } from './platform-permission.guard';
import { PlatformRolesController } from './platform-roles.controller';
import { PromotionsController } from './promotions.controller';
import { ProviderReviewController } from './provider-review.controller';

/**
 * Platform Admin Dashboard routes of the Management API, under `/api/v1/management/admin`.
 *
 * Authorization here is platform role plus platform permission (register §7), re-read on every
 * request, under the identity safeguards of ADR-0003. Never imports the Provider Dashboard routes.
 */
@Module({
  imports: [CatalogModule, IdentityModule, ProvidersModule],
  controllers: [
    ProviderReviewController,
    AccountsController,
    PlatformRolesController,
    PromotionsController,
  ],
  providers: [PlatformPermissionGuard],
})
export class PlatformAdminApiModule {}

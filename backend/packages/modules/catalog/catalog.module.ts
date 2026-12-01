import { Module } from '@nestjs/common';
import { ActivitiesService } from './application/activities.service';

/**
 * Catalog (Phase 3, first slice): provider-owned activity drafts and their append-only version
 * history. Authorization comes from the providers module (OrganizationAccessService) before any
 * method here runs; audit records come from the global audit module.
 */
@Module({
  providers: [ActivitiesService],
  exports: [ActivitiesService],
})
export class CatalogModule {}

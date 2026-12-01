import { Module } from '@nestjs/common';
import { AuditModule } from '../audit';
import { IdentityModule } from '../identity';
import { OrganizationAccessService } from './application/organization-access.service';
import { OrganizationsService } from './application/organizations.service';
import { ProviderApplicationsService } from './application/provider-applications.service';
import { ProviderEmailHandler } from './infrastructure/provider-email.handler';

/**
 * Providers (BACKEND_ARCHITECTURE.md §4.1): organizations (A3: one entity typed Business or
 * Organizer), memberships, branches and provider applications with their review history.
 * Uses identity only through its public API.
 */
@Module({
  imports: [IdentityModule, AuditModule],
  providers: [
    OrganizationAccessService,
    OrganizationsService,
    ProviderApplicationsService,
    ProviderEmailHandler,
  ],
  exports: [OrganizationAccessService, OrganizationsService, ProviderApplicationsService],
})
export class ProvidersModule {}

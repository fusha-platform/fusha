import { Module } from '@nestjs/common';
import { PlatformModule } from '../../../packages/shared/src/platform/platform.module';

/**
 * Root module of the Management API: the entry point for the Management Dashboard web
 * application, which hosts the independent Provider Dashboard and Platform Admin Dashboard
 * (ADR-0002).
 *
 * It mounts the shared platform and, as business slices are approved, only the provider- and
 * administration-facing presentation modules. Domain, application and persistence code lives in
 * packages/modules and is shared with the Customer API; it is never duplicated here.
 */
@Module({
  imports: [PlatformModule],
})
export class ManagementApiModule {}

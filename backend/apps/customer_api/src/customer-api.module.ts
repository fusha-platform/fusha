import { Module } from '@nestjs/common';
import { PlatformModule } from '../../../packages/shared/src/platform/platform.module';

/**
 * Root module of the Customer API: the entry point for Customer Mobile.
 *
 * It mounts the shared platform and, as business slices are approved, only the customer-facing
 * presentation modules. Domain, application and persistence code lives in packages/modules and
 * is shared with the Management API; it is never duplicated here.
 */
@Module({
  imports: [PlatformModule],
})
export class CustomerApiModule {}

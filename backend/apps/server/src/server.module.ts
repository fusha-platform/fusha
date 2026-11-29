import { Module } from '@nestjs/common';
import { RouterModule } from '@nestjs/core';
import { CustomerApiModule } from '../../customer_api/src/customer-api.module';
import { ManagementApiModule } from '../../management_api/src/management-api.module';
import { PlatformModule } from '../../../packages/shared/src/platform/platform.module';
import { API_ROUTES } from './api-surfaces';

/**
 * Root module of the single backend process (ADR-0006): one deployment unit, one NestJS
 * application, one database.
 *
 * It mounts the shared platform once (global fail-closed authentication guard, Problem Details,
 * request correlation, persistence, health) and both API surfaces under their own route
 * prefixes. The surfaces contain only presentation wiring. Domain, application and persistence
 * code lives in packages/modules and is shared, never duplicated per surface.
 */
@Module({
  imports: [
    PlatformModule,
    CustomerApiModule,
    ManagementApiModule,
    RouterModule.register(API_ROUTES),
  ],
})
export class ServerModule {}

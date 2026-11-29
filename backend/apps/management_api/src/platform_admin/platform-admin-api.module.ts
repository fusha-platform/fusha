import { Module } from '@nestjs/common';

/**
 * Platform Admin Dashboard routes of the Management API, under `/api/v1/management/admin`.
 *
 * Authorization here is platform role plus granular permission, under the identity safeguards
 * of ADR-0003. The permission catalogue (AUTH-02) is open, so no permission identifiers exist
 * yet. Never imports the Provider Dashboard routes.
 */
@Module({})
export class PlatformAdminApiModule {}

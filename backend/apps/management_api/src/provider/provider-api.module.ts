import { Module } from '@nestjs/common';

/**
 * Provider Dashboard routes of the Management API, under `/api/v1/management/providers`.
 *
 * Authorization here is provider membership role plus granular permission, with the provider
 * context resolved on the server; a selected context is a hint, never a grant. The path shape
 * of the provider context depends on the Organization mapping (A3) and is not decided yet.
 * Never imports the Platform Admin routes.
 */
@Module({})
export class ProviderApiModule {}

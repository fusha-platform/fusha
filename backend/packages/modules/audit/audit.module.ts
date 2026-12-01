import { Global, Module } from '@nestjs/common';
import { AuditService } from './application/audit.service';

/** Audit records for security-sensitive actions (DATA_MODEL.md §11.4). Used by every module. */
@Global()
@Module({ providers: [AuditService], exports: [AuditService] })
export class AuditModule {}

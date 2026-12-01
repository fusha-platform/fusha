import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../shared/src/generated/prisma/client';

/** Who performed an audited action (ATT-07): a user, or the system for trusted operations. */
export type AuditActor = { type: 'user'; userId: string } | { type: 'system' };

export interface AuditEntry {
  actor: AuditActor;
  /** Stable action identifier, `<area>.<verb>`, for example `provider_application.approved`. */
  action: string;
  targetType: string;
  targetId: string;
  previousState?: Prisma.InputJsonObject;
  newState?: Prisma.InputJsonObject;
  /** Non-sensitive context only. Never tokens, passwords or document contents. */
  metadata?: Prisma.InputJsonObject;
}

/**
 * The audit module owns `audit_records` (BACKEND_ARCHITECTURE.md §4.2). Callers record inside the
 * transaction that commits the audited change, so the record exists if and only if the change
 * does. Records are append-only; the database rejects UPDATE and DELETE.
 */
@Injectable()
export class AuditService {
  public async record(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void> {
    await tx.auditRecord.create({
      data: {
        actorType: entry.actor.type,
        actorId: entry.actor.type === 'user' ? entry.actor.userId : null,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        previousState: entry.previousState,
        newState: entry.newState,
        metadata: entry.metadata,
      },
    });
  }
}

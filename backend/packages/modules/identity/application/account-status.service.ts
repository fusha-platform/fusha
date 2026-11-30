import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type { AccountStatus } from '../domain/identity-rules';
import { revokeAllSessions } from './authentication.service';

/**
 * Changes an account's state (D-A3). Suspending or disabling revokes every active session in the
 * same transaction and bumps `authz_ver`. Setting Active is the explicit reactivation ADR-0003
 * requires. No route exposes this yet: the audited admin operation, with its permissions and
 * approvals, is Phase 2.
 */
@Injectable()
export class AccountStatusService {
  public constructor(private readonly prisma: PrismaService) {}

  public async setAccountStatus(userId: string, status: AccountStatus): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: status, authzVersion: { increment: 1 } },
      });
      if (status !== 'Active')
        await revokeAllSessions(tx, userId, `account_${status.toLowerCase()}`);
    });
  }
}

import { Injectable } from '@nestjs/common';
import type { AuditActor } from '../../audit';
import { AuditService } from '../../audit';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type { AccountStatus } from '../domain/identity-rules';
import { assertSuperAdminRemains, PlatformErrors } from '../domain/platform-authorization';
import { revokeAllSessions } from './authentication.service';
import { lockAndCountOtherSuperAdmins } from './super-admin-lock';

/**
 * Changes an account's state (D-A3, ADR-0003). In one transaction it checks the last Super Admin
 * (item 4), updates the state, bumps `authz_ver`, revokes every session when the account leaves
 * Active, and writes the audit record. Setting Active is the explicit reactivation of item 8.
 * Who may call it is decided by the caller (PlatformAdministrationService applies the ceiling).
 */
@Injectable()
export class AccountStatusService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  public async setAccountStatus(
    userId: string,
    status: AccountStatus,
    actor: AuditActor,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({
        where: { id: userId },
        select: { accountStatus: true },
      });
      if (!current) throw PlatformErrors.notFound();
      if (current.accountStatus === status) {
        throw PlatformErrors.invalidState(`The account is already ${status}.`);
      }
      if (status !== 'Active') {
        const remaining = await lockAndCountOtherSuperAdmins(tx, userId);
        const isSuperAdmin = await tx.platformRoleAssignment.count({
          where: { userId, role: 'SuperAdmin', status: 'Active' },
        });
        if (isSuperAdmin > 0 && current.accountStatus === 'Active') {
          assertSuperAdminRemains(remaining);
        }
      }
      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: status, authzVersion: { increment: 1 } },
      });
      if (status !== 'Active') {
        await revokeAllSessions(tx, userId, `account_${status.toLowerCase()}`);
      }
      await this.audit.record(tx, {
        actor,
        action: status === 'Active' ? 'account.reactivated' : `account.${status.toLowerCase()}`,
        targetType: 'user',
        targetId: userId,
        previousState: { accountStatus: current.accountStatus },
        newState: { accountStatus: status },
      });
    });
  }
}

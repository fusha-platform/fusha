import { Injectable } from '@nestjs/common';
import type { AuditActor } from '../../audit';
import { AuditService } from '../../audit';
import type { Page, PageQuery } from '../../../shared/src/http/pagination';
import { pageArgs, toPage } from '../../../shared/src/http/pagination';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type { AccountStatus } from '../domain/identity-rules';
import { normalizeEmail } from '../domain/identity-rules';
import type { AssignablePlatformRole } from '../domain/platform-authorization';
import {
  assertIndependentApprover,
  assertMayManageAccount,
  assertRoleRequestAllowed,
  assertSuperAdminRemains,
  PlatformErrors,
} from '../domain/platform-authorization';
import { AccountStatusService } from './account-status.service';
import { IdentityDirectory } from './identity-directory';
import { MfaService } from './mfa.service';
import { lockAndCountOtherSuperAdmins } from './super-admin-lock';

export interface AdminUserView {
  id: string;
  email: string;
  displayName?: string;
  emailVerified: boolean;
  accountStatus: AccountStatus;
  platformRoles: AssignablePlatformRole[];
  mfaEnrolled: boolean;
}

export interface RoleRequestView {
  id: string;
  action: 'grant' | 'revoke';
  role: AssignablePlatformRole;
  targetUserId: string;
  requestedById: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  reason?: string;
  decidedById?: string;
  decidedAt?: Date;
  createdAt: Date;
}

/** Allowed account-state changes. Disabled returns to Active only explicitly (ADR-0003 item 8). */
const STATUS_TRANSITIONS: Record<AccountStatus, AccountStatus[]> = {
  Active: ['Suspended', 'Disabled'],
  Suspended: ['Active', 'Disabled'],
  Disabled: ['Active'],
};

const userActor = (userId: string): AuditActor => ({ type: 'user', userId });

/**
 * Platform administration use cases owned by identity (BACKEND_ARCHITECTURE.md §4.2): account
 * state, platform role requests and the one-time Super Admin bootstrap. Callers are authorized
 * by PlatformAuthorizationService first; this service applies the ADR-0003 safeguards.
 */
@Injectable()
export class PlatformAdministrationService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly directory: IdentityDirectory,
    private readonly accounts: AccountStatusService,
    private readonly audit: AuditService,
    private readonly mfa: MfaService,
  ) {}

  public async findUsers(email: string): Promise<AdminUserView[]> {
    const account = await this.directory.findByEmail(email);
    return account ? [await this.view(account.id)] : [];
  }

  public async getUser(userId: string): Promise<AdminUserView> {
    return this.view(userId);
  }

  public async changeAccountStatus(
    actorId: string,
    targetId: string,
    status: AccountStatus,
  ): Promise<AdminUserView> {
    const target = await this.directory.get(targetId);
    if (!target) throw PlatformErrors.notFound();
    assertMayManageAccount({
      actorId,
      actorRoles: await this.directory.activeRoles(actorId),
      targetId,
      targetRoles: await this.directory.activeRoles(targetId),
    });
    if (!STATUS_TRANSITIONS[target.accountStatus].includes(status)) {
      throw PlatformErrors.invalidState(
        `An account cannot move from ${target.accountStatus} to ${status}.`,
      );
    }
    await this.accounts.setAccountStatus(targetId, status, userActor(actorId));
    return this.view(targetId);
  }

  /**
   * Resets the authenticator of an account that lost it and its recovery codes (ADR-0008 §6).
   * Same ceiling as account state: never one's own account, never above one's own authority.
   * Revokes every session of the account; the user signs in with the password and enrolls again.
   */
  public async resetMfa(actorId: string, targetId: string): Promise<AdminUserView> {
    const target = await this.directory.get(targetId);
    if (!target) throw PlatformErrors.notFound();
    assertMayManageAccount({
      actorId,
      actorRoles: await this.directory.activeRoles(actorId),
      targetId,
      targetRoles: await this.directory.activeRoles(targetId),
    });
    await this.mfa.reset(targetId, userActor(actorId));
    return this.view(targetId);
  }

  public async requestRoleChange(
    actorId: string,
    input: {
      targetUserId: string;
      action: 'grant' | 'revoke';
      role: AssignablePlatformRole;
      reason?: string;
    },
  ): Promise<RoleRequestView> {
    const target = await this.directory.get(input.targetUserId);
    if (!target) throw PlatformErrors.notFound();
    assertRoleRequestAllowed({
      actorId,
      targetId: target.id,
      action: input.action,
      role: input.role,
      targetRoles: await this.directory.activeRoles(target.id),
    });
    if (input.action === 'grant' && !target.emailVerified) throw PlatformErrors.emailNotVerified();
    try {
      return await this.prisma.$transaction(async (tx) => {
        const request = await tx.platformRoleRequest.create({
          data: {
            action: input.action,
            role: input.role,
            targetUserId: target.id,
            requestedById: actorId,
            reason: input.reason,
          },
        });
        await this.audit.record(tx, {
          actor: userActor(actorId),
          action: 'platform_role_request.created',
          targetType: 'platform_role_request',
          targetId: request.id,
          newState: { action: input.action, role: input.role, targetUserId: target.id },
        });
        return toRequestView(request);
      });
    } catch (error) {
      if ((error as { code?: unknown }).code === 'P2002') {
        throw PlatformErrors.invalidState(
          'A request for this account and role is already pending.',
        );
      }
      throw error;
    }
  }

  public async listRoleRequests(
    status: RoleRequestView['status'] | undefined,
    query: PageQuery,
  ): Promise<Page<RoleRequestView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.platformRoleRequest.findMany({
      where: { AND: [status ? { status } : {}, args.where] },
      take: args.take,
      orderBy: args.orderBy,
    });
    return toPage(rows, query, toRequestView);
  }

  /**
   * Independent approval (ADR-0003 items 5 and 7): the approver is neither the requester nor the
   * target. The decision, the role change, `authz_ver` and the audit records commit together.
   */
  public async approveRoleRequest(actorId: string, requestId: string): Promise<RoleRequestView> {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.platformRoleRequest.findUnique({ where: { id: requestId } });
      if (!request) throw PlatformErrors.notFound();
      assertIndependentApprover(request.requestedById, actorId);
      if (request.targetUserId === actorId) {
        throw PlatformErrors.separationOfDuties('You cannot approve a role change for yourself.');
      }
      const now = new Date();
      const claimed = await tx.platformRoleRequest.updateMany({
        where: { id: requestId, status: 'Pending' },
        data: { status: 'Approved', decidedById: actorId, decidedAt: now },
      });
      if (claimed.count === 0) throw PlatformErrors.invalidState('The request is not pending.');

      if (request.action === 'grant') {
        const target = await this.directory.get(request.targetUserId, tx);
        if (!target || target.accountStatus !== 'Active' || !target.emailVerified) {
          throw PlatformErrors.invalidState('The account is not eligible for a platform role.');
        }
        const existing = await tx.platformRoleAssignment.count({
          where: { userId: request.targetUserId, role: request.role, status: 'Active' },
        });
        if (existing > 0) throw PlatformErrors.invalidState('The account already holds this role.');
        await tx.platformRoleAssignment.create({
          data: {
            userId: request.targetUserId,
            role: request.role,
            grantedById: request.requestedById,
            approvedById: actorId,
          },
        });
      } else {
        if (request.role === 'SuperAdmin') {
          assertSuperAdminRemains(await lockAndCountOtherSuperAdmins(tx, request.targetUserId));
        }
        const revoked = await tx.platformRoleAssignment.updateMany({
          where: { userId: request.targetUserId, role: request.role, status: 'Active' },
          data: { status: 'Revoked', revokedById: actorId, revokedAt: now },
        });
        if (revoked.count === 0)
          throw PlatformErrors.invalidState('The account does not hold this role.');
      }
      await this.directory.bumpAuthorizationVersion(tx, request.targetUserId);
      await this.audit.record(tx, {
        actor: userActor(actorId),
        action: request.action === 'grant' ? 'platform_role.granted' : 'platform_role.revoked',
        targetType: 'user',
        targetId: request.targetUserId,
        newState: { role: request.role },
        metadata: { requestId, requestedById: request.requestedById },
      });
      return toRequestView({
        ...request,
        status: 'Approved',
        decidedById: actorId,
        decidedAt: now,
      });
    });
  }

  public async rejectRoleRequest(actorId: string, requestId: string): Promise<RoleRequestView> {
    return this.closeRoleRequest(actorId, requestId, 'Rejected');
  }

  /** Only the requester may cancel their own pending request. */
  public async cancelRoleRequest(actorId: string, requestId: string): Promise<RoleRequestView> {
    return this.closeRoleRequest(actorId, requestId, 'Cancelled');
  }

  /**
   * One-time bootstrap (AUTH-06, register §7): makes two existing, verified, Active accounts Super
   * Admins, so independent approval is possible from the start. Refused once any Super Admin exists.
   * Runs from the server CLI only; there is no route.
   */
  public async bootstrapSuperAdmins(emails: string[]): Promise<string[]> {
    const normalized = [...new Set(emails.map(normalizeEmail))];
    if (normalized.length !== 2) {
      throw PlatformErrors.invalidState('Bootstrap needs exactly two different email addresses.');
    }
    return this.prisma.$transaction(async (tx) => {
      if ((await lockAndCountOtherSuperAdmins(tx, '00000000-0000-0000-0000-000000000000')) > 0) {
        throw PlatformErrors.invalidState('Super Admins already exist; bootstrap is closed.');
      }
      const ids: string[] = [];
      for (const email of normalized) {
        const account = await this.directory.findByEmail(email, tx);
        if (!account || account.accountStatus !== 'Active' || !account.emailVerified) {
          throw PlatformErrors.invalidState(
            'Each bootstrap account must exist, be Active and have a verified email.',
          );
        }
        await tx.platformRoleAssignment.create({
          data: { userId: account.id, role: 'SuperAdmin' },
        });
        await this.directory.bumpAuthorizationVersion(tx, account.id);
        await this.audit.record(tx, {
          actor: { type: 'system' },
          action: 'platform_role.bootstrapped',
          targetType: 'user',
          targetId: account.id,
          newState: { role: 'SuperAdmin' },
        });
        ids.push(account.id);
      }
      return ids;
    });
  }

  private async closeRoleRequest(
    actorId: string,
    requestId: string,
    status: 'Rejected' | 'Cancelled',
  ): Promise<RoleRequestView> {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.platformRoleRequest.findUnique({ where: { id: requestId } });
      if (!request) throw PlatformErrors.notFound();
      if (status === 'Cancelled' && request.requestedById !== actorId) {
        throw PlatformErrors.forbidden('Only the requester can cancel a request.');
      }
      if (status === 'Rejected') assertIndependentApprover(request.requestedById, actorId);
      const now = new Date();
      const closed = await tx.platformRoleRequest.updateMany({
        where: { id: requestId, status: 'Pending' },
        data: { status, decidedById: actorId, decidedAt: now },
      });
      if (closed.count === 0) throw PlatformErrors.invalidState('The request is not pending.');
      await this.audit.record(tx, {
        actor: userActor(actorId),
        action: `platform_role_request.${status.toLowerCase()}`,
        targetType: 'platform_role_request',
        targetId: requestId,
        previousState: { status: 'Pending' },
        newState: { status },
      });
      return toRequestView({ ...request, status, decidedById: actorId, decidedAt: now });
    });
  }

  private async view(userId: string): Promise<AdminUserView> {
    const account = await this.directory.get(userId);
    if (!account) throw PlatformErrors.notFound();
    return {
      id: account.id,
      email: account.email,
      ...(account.displayName ? { displayName: account.displayName } : {}),
      emailVerified: account.emailVerified,
      accountStatus: account.accountStatus,
      platformRoles: await this.directory.activeRoles(userId),
      mfaEnrolled: await this.mfa.hasActiveFactor(userId),
    };
  }
}

function toRequestView(row: {
  id: string;
  action: 'grant' | 'revoke';
  role: AssignablePlatformRole;
  targetUserId: string;
  requestedById: string;
  status: RoleRequestView['status'];
  reason: string | null;
  decidedById: string | null;
  decidedAt: Date | null;
  createdAt: Date;
}): RoleRequestView {
  return {
    id: row.id,
    action: row.action,
    role: row.role,
    targetUserId: row.targetUserId,
    requestedById: row.requestedById,
    status: row.status,
    ...(row.reason ? { reason: row.reason } : {}),
    ...(row.decidedById ? { decidedById: row.decidedById } : {}),
    ...(row.decidedAt ? { decidedAt: row.decidedAt } : {}),
    createdAt: row.createdAt,
  };
}

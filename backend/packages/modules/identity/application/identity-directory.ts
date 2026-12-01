import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type { AccountStatus } from '../domain/identity-rules';
import { normalizeEmail } from '../domain/identity-rules';
import type { AssignablePlatformRole } from '../domain/platform-authorization';

export interface AccountSummary {
  id: string;
  email: string;
  displayName: string | null;
  emailVerified: boolean;
  accountStatus: AccountStatus;
}

const SUMMARY = {
  id: true,
  email: true,
  displayName: true,
  emailVerifiedAt: true,
  accountStatus: true,
} as const;

/**
 * Read access and the one write other modules need from identity, through its public API
 * (BACKEND_ARCHITECTURE.md §4.3). Other modules never query identity tables directly.
 */
@Injectable()
export class IdentityDirectory {
  public constructor(private readonly prisma: PrismaService) {}

  public async findByEmail(
    email: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<AccountSummary | null> {
    const user = await db.user.findUnique({
      where: { email: normalizeEmail(email) },
      select: SUMMARY,
    });
    return user && toSummary(user);
  }

  public async get(
    userId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<AccountSummary | null> {
    const user = await db.user.findUnique({ where: { id: userId }, select: SUMMARY });
    return user && toSummary(user);
  }

  public async getMany(userIds: string[]): Promise<Map<string, AccountSummary>> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: [...new Set(userIds)] } },
      select: SUMMARY,
    });
    return new Map(users.map((user) => [user.id, toSummary(user)]));
  }

  public async activeRoles(
    userId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<AssignablePlatformRole[]> {
    const rows = await db.platformRoleAssignment.findMany({
      where: { userId, status: 'Active' },
      select: { role: true },
      orderBy: { role: 'asc' },
    });
    return rows.map((row) => row.role);
  }

  /**
   * Marks the account's authorization as changed. Access tokens carrying an older `authz_ver` stop
   * working, so the client refreshes and every later request sees the new state (AUTH-07, D-A4).
   */
  public async bumpAuthorizationVersion(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    await tx.user.update({ where: { id: userId }, data: { authzVersion: { increment: 1 } } });
  }
}

function toSummary(user: {
  id: string;
  email: string;
  displayName: string | null;
  emailVerifiedAt: Date | null;
  accountStatus: AccountStatus;
}): AccountSummary {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    emailVerified: user.emailVerifiedAt !== null,
    accountStatus: user.accountStatus,
  };
}

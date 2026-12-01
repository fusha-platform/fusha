import type { Prisma } from '../../../shared/src/generated/prisma/client';

// Arbitrary constant key: serializes every change that can reduce the number of active Super Admins.
const SUPER_ADMIN_LOCK_KEY = 4_201_300;

/**
 * Takes the transaction-scoped lock for Super Admin changes, then counts the active Super Admins
 * (role Active and account Active) other than `excludeUserId`. Two concurrent removals cannot both
 * see a remaining Super Admin that the other is removing.
 */
export async function lockAndCountOtherSuperAdmins(
  tx: Prisma.TransactionClient,
  excludeUserId: string,
): Promise<number> {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(${SUPER_ADMIN_LOCK_KEY})`;
  return tx.platformRoleAssignment.count({
    where: {
      role: 'SuperAdmin',
      status: 'Active',
      userId: { not: excludeUserId },
      user: { accountStatus: 'Active' },
    },
  });
}

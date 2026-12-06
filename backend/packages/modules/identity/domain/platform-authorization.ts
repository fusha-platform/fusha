import { ApplicationError } from '../../../shared/src/kernel/application-error';

/** Platform roles with an assignment row. `Customer` is implicit for every account (AUTH-01). */
export type AssignablePlatformRole = 'Admin' | 'SuperAdmin';
export type PlatformRoleName = 'Customer' | AssignablePlatformRole;

/**
 * Phase 2 platform permission catalogue (AUTH-02 subset, register §7). Roles supply these
 * defaults; there is no per-account customization yet. Super Admin holds every Admin
 * operational permission, but never a way around the ADR-0003 safeguards.
 */
export const PLATFORM_PERMISSIONS = {
  'provider_applications.review': ['Admin', 'SuperAdmin'],
  'accounts.read': ['Admin', 'SuperAdmin'],
  'accounts.manage_status': ['Admin', 'SuperAdmin'],
  'promotions.manage': ['Admin', 'SuperAdmin'],
  'platform_roles.request': ['SuperAdmin'],
  'platform_roles.decide': ['SuperAdmin'],
  'accounts.reset_mfa': ['SuperAdmin'],
} as const satisfies Record<string, readonly AssignablePlatformRole[]>;

export type PlatformPermission = keyof typeof PLATFORM_PERMISSIONS;

export function hasPlatformPermission(
  roles: readonly AssignablePlatformRole[],
  permission: PlatformPermission,
): boolean {
  const allowed: readonly AssignablePlatformRole[] = PLATFORM_PERMISSIONS[permission];
  return roles.some((role) => allowed.includes(role));
}

const RANK: Record<PlatformRoleName, number> = { Customer: 0, Admin: 1, SuperAdmin: 2 };
const highest = (roles: readonly AssignablePlatformRole[]): number =>
  Math.max(0, ...roles.map((role) => RANK[role]));

export const PlatformErrors = {
  forbidden: (message = 'You are not allowed to perform this operation.'): ApplicationError =>
    new ApplicationError({ code: 'forbidden', category: 'authorization', message }),
  separationOfDuties: (message: string): ApplicationError =>
    new ApplicationError({ code: 'separation_of_duties', category: 'authorization', message }),
  lastSuperAdmin: (): ApplicationError =>
    new ApplicationError({
      code: 'last_super_admin',
      category: 'business',
      message: 'The change would leave the platform without an active Super Admin.',
    }),
  invalidState: (message: string): ApplicationError =>
    new ApplicationError({ code: 'invalid_state_transition', category: 'business', message }),
  notFound: (): ApplicationError =>
    new ApplicationError({
      code: 'not_found',
      category: 'not_found',
      message: 'The resource does not exist or is not visible to you.',
    }),
  emailNotVerified: (): ApplicationError =>
    new ApplicationError({
      code: 'email_not_verified',
      category: 'authorization',
      message: 'Verify your email address first.',
    }),
  mfaRequired: (): ApplicationError =>
    new ApplicationError({
      code: 'mfa_required',
      category: 'authorization',
      message:
        'Platform administration requires a session that completed multi-factor authentication.',
    }),
  mfaEnrollmentRequired: (): ApplicationError =>
    new ApplicationError({
      code: 'mfa_enrollment_required',
      category: 'authorization',
      message: 'Enroll an authenticator before using platform administration.',
    }),
};

/**
 * Delegation ceiling for account administration (ADR-0003 item 6): an actor may change the
 * account state only of accounts whose highest platform role is strictly below the actor's own.
 * Nobody acts on their own account (item 10).
 */
export function assertMayManageAccount(input: {
  actorId: string;
  actorRoles: readonly AssignablePlatformRole[];
  targetId: string;
  targetRoles: readonly AssignablePlatformRole[];
}): void {
  if (input.actorId === input.targetId) {
    throw PlatformErrors.separationOfDuties('You cannot change the state of your own account.');
  }
  const actor = highest(input.actorRoles);
  const target = highest(input.targetRoles);
  // Super Admins may act on other Super Admins; everyone else only on lower roles.
  if (!(target < actor || (actor === RANK.SuperAdmin && target === RANK.SuperAdmin))) {
    throw PlatformErrors.forbidden('That account holds authority you cannot manage.');
  }
}

/** Requests that would grant or remove authority on oneself are never allowed (ADR-0003 item 10). */
export function assertRoleRequestAllowed(input: {
  actorId: string;
  targetId: string;
  action: 'grant' | 'revoke';
  role: AssignablePlatformRole;
  targetRoles: readonly AssignablePlatformRole[];
}): void {
  if (input.actorId === input.targetId) {
    throw PlatformErrors.separationOfDuties('You cannot request a role change for yourself.');
  }
  const holds = input.targetRoles.includes(input.role);
  if (input.action === 'grant' && holds) {
    throw PlatformErrors.invalidState('The account already holds this role.');
  }
  if (input.action === 'revoke' && !holds) {
    throw PlatformErrors.invalidState('The account does not hold this role.');
  }
}

/** The approver of a high-impact request is never its requester (ADR-0003 items 5 and 7). */
export function assertIndependentApprover(requesterId: string, approverId: string): void {
  if (requesterId === approverId) {
    throw PlatformErrors.separationOfDuties('A request must be approved by another Super Admin.');
  }
}

/** Last Super Admin protection (ADR-0003 item 4). `remaining` excludes the account being changed. */
export function assertSuperAdminRemains(remaining: number): void {
  if (remaining < 1) throw PlatformErrors.lastSuperAdmin();
}

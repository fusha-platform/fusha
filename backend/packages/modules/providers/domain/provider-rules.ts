import { ApplicationError } from '../../../shared/src/kernel/application-error';

export type OrganizationType = 'Business' | 'Organizer';
export type MembershipRole = 'Owner' | 'Staff';
export type MembershipStatus = 'Pending' | 'Active' | 'Suspended' | 'Revoked';
export type ApplicationStatus =
  'Draft' | 'PendingReview' | 'ChangesRequested' | 'Approved' | 'Rejected' | 'Withdrawn';

/**
 * Organization permission catalogue (AUTH-02 subset, register §7). A membership's role supplies
 * its permissions; there is no per-member customization yet, so nobody can exceed the role
 * ceiling (§2.1 item 4).
 */
export type OrganizationPermission =
  | 'organization.read'
  | 'organization.update'
  | 'memberships.read'
  | 'memberships.manage'
  | 'branches.read'
  | 'branches.manage'
  | 'activities.read'
  | 'activities.manage';

// Activity authoring stays Owner-only (fail closed) until Staff catalog permissions are decided.
export const ROLE_PERMISSIONS: Record<MembershipRole, readonly OrganizationPermission[]> = {
  Owner: [
    'organization.read',
    'organization.update',
    'memberships.read',
    'memberships.manage',
    'branches.read',
    'branches.manage',
    'activities.read',
    'activities.manage',
  ],
  Staff: ['organization.read', 'branches.read', 'activities.read'],
};

/** Read permissions stay available while an organization is suspended; changes do not. */
const READ_ONLY: readonly OrganizationPermission[] = [
  'organization.read',
  'memberships.read',
  'branches.read',
  'activities.read',
];

export function hasOrganizationPermission(
  role: MembershipRole,
  permission: OrganizationPermission,
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function permissionAllowedForStatus(
  status: 'Approved' | 'Suspended',
  permission: OrganizationPermission,
): boolean {
  return status === 'Approved' || READ_ONLY.includes(permission);
}

/**
 * Only an approved organization may publish (DATA_MODEL.md §11.1). Organizations exist only after
 * approval, so this guards against suspension. Catalog and Publishing call it through the index.
 */
export function canPublish(organization: { status: 'Approved' | 'Suspended' }): boolean {
  return organization.status === 'Approved';
}

export const ProviderErrors = {
  notFound: (): ApplicationError =>
    new ApplicationError({
      code: 'not_found',
      category: 'not_found',
      message: 'The resource does not exist or is not visible to you.',
    }),
  forbidden: (message = 'You are not allowed to perform this operation.'): ApplicationError =>
    new ApplicationError({ code: 'forbidden', category: 'authorization', message }),
  invalidState: (message: string): ApplicationError =>
    new ApplicationError({ code: 'invalid_state_transition', category: 'business', message }),
  separationOfDuties: (message: string): ApplicationError =>
    new ApplicationError({ code: 'separation_of_duties', category: 'authorization', message }),
  emailNotVerified: (): ApplicationError =>
    new ApplicationError({
      code: 'email_not_verified',
      category: 'authorization',
      message: 'Verify your email address first.',
    }),
  openApplicationExists: (): ApplicationError =>
    new ApplicationError({
      code: 'open_application_exists',
      category: 'business',
      message: 'You already have an open application for this organization type.',
    }),
  inviteeNotFound: (): ApplicationError =>
    new ApplicationError({
      code: 'invitee_not_found',
      category: 'not_found',
      message: 'No active account with that email can be invited.',
    }),
  membershipExists: (): ApplicationError =>
    new ApplicationError({
      code: 'membership_exists',
      category: 'business',
      message: 'This user already has a membership in the organization.',
    }),
  branchesNotSupported: (): ApplicationError =>
    new ApplicationError({
      code: 'branches_not_supported',
      category: 'business',
      message: 'Only Business organizations have branches.',
    }),
};

// Provider application lifecycle (D-04, §3.1 item 8). Review history lives in separate rows.
export type ApplicationAction =
  'edit' | 'submit' | 'withdraw' | 'approve' | 'reject' | 'request_changes';

const APPLICATION_TRANSITIONS: Record<
  ApplicationAction,
  { from: readonly ApplicationStatus[]; to: ApplicationStatus | 'unchanged' }
> = {
  edit: { from: ['Draft', 'ChangesRequested'], to: 'unchanged' },
  submit: { from: ['Draft', 'ChangesRequested'], to: 'PendingReview' },
  withdraw: { from: ['Draft', 'PendingReview', 'ChangesRequested'], to: 'Withdrawn' },
  approve: { from: ['PendingReview'], to: 'Approved' },
  reject: { from: ['PendingReview'], to: 'Rejected' },
  request_changes: { from: ['PendingReview'], to: 'ChangesRequested' },
};

/** The status after `action`, or `invalid_state_transition`. Rejected and Withdrawn are final. */
export function nextApplicationStatus(
  current: ApplicationStatus,
  action: ApplicationAction,
): ApplicationStatus {
  const rule = APPLICATION_TRANSITIONS[action];
  if (!rule.from.includes(current)) {
    throw ProviderErrors.invalidState(`An application in ${current} cannot be ${action}.`);
  }
  return rule.to === 'unchanged' ? current : rule.to;
}

// Membership lifecycle (§2.1 item 7: Pending, Active, Suspended, Revoked).
export type MembershipAction = 'accept' | 'decline' | 'suspend' | 'reactivate' | 'revoke';

const MEMBERSHIP_TRANSITIONS: Record<
  MembershipAction,
  { from: readonly MembershipStatus[]; to: MembershipStatus }
> = {
  accept: { from: ['Pending'], to: 'Active' },
  decline: { from: ['Pending'], to: 'Revoked' },
  suspend: { from: ['Active'], to: 'Suspended' },
  reactivate: { from: ['Suspended'], to: 'Active' },
  revoke: { from: ['Pending', 'Active', 'Suspended'], to: 'Revoked' },
};

export function nextMembershipStatus(
  current: MembershipStatus,
  action: MembershipAction,
): MembershipStatus {
  const rule = MEMBERSHIP_TRANSITIONS[action];
  if (!rule.from.includes(current)) {
    throw ProviderErrors.invalidState(`A ${current} membership cannot be ${action}ed.`);
  }
  return rule.to;
}

/**
 * Who may change a membership on the organization's behalf. Owner memberships change only through
 * the ownership-transfer operation (AUTH-04, not yet available), which also protects the last
 * Owner. Nobody changes their own membership this way (ADR-0003 item 10).
 */
export function assertMembershipManageable(
  actorUserId: string,
  target: { userId: string; role: MembershipRole },
): void {
  if (target.role === 'Owner') {
    throw ProviderErrors.forbidden('Owner memberships change only through ownership transfer.');
  }
  if (target.userId === actorUserId) {
    throw ProviderErrors.separationOfDuties('You cannot change your own membership.');
  }
}

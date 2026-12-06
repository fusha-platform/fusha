import type { IdentityDirectory, MfaService } from '../../packages/modules/identity';
import { PlatformAuthorizationService } from '../../packages/modules/identity';
import {
  assertIndependentApprover,
  assertMayManageAccount,
  assertRoleRequestAllowed,
  assertSuperAdminRemains,
  hasPlatformPermission,
} from '../../packages/modules/identity/domain/platform-authorization';
import {
  assertMembershipManageable,
  canPublish,
  hasOrganizationPermission,
  nextApplicationStatus,
  nextMembershipStatus,
  permissionAllowedForStatus,
} from '../../packages/modules/providers/domain/provider-rules';
import type { AuthenticatedPrincipal } from '../../packages/shared/src/auth/access-token-verifier';
import { pageArgs, toPage } from '../../packages/shared/src/http/pagination';

describe('platform permissions', () => {
  it('gives Admins review and account permissions, and only Super Admins role permissions', () => {
    expect(hasPlatformPermission(['Admin'], 'provider_applications.review')).toBe(true);
    expect(hasPlatformPermission(['Admin'], 'accounts.manage_status')).toBe(true);
    expect(hasPlatformPermission(['Admin'], 'platform_roles.request')).toBe(false);
    expect(hasPlatformPermission(['SuperAdmin'], 'platform_roles.decide')).toBe(true);
    expect(hasPlatformPermission([], 'accounts.read')).toBe(false);
  });

  it('applies the delegation ceiling to account changes', () => {
    const manage =
      (actorRoles: ('Admin' | 'SuperAdmin')[], targetRoles: ('Admin' | 'SuperAdmin')[]) => () =>
        assertMayManageAccount({ actorId: 'a', actorRoles, targetId: 't', targetRoles });
    expect(manage(['Admin'], [])).not.toThrow();
    expect(manage(['Admin'], ['Admin'])).toThrow(expect.objectContaining({ code: 'forbidden' }));
    expect(manage(['Admin'], ['SuperAdmin'])).toThrow(
      expect.objectContaining({ code: 'forbidden' }),
    );
    expect(manage(['SuperAdmin'], ['Admin'])).not.toThrow();
    expect(manage(['SuperAdmin'], ['SuperAdmin'])).not.toThrow();
    expect(() =>
      assertMayManageAccount({
        actorId: 'a',
        actorRoles: ['SuperAdmin'],
        targetId: 'a',
        targetRoles: [],
      }),
    ).toThrow(expect.objectContaining({ code: 'separation_of_duties' }));
  });

  it('refuses self-requests and mismatched role requests', () => {
    const base = { actorId: 'a', targetId: 't', role: 'Admin' as const };
    expect(() =>
      assertRoleRequestAllowed({ ...base, targetId: 'a', action: 'grant', targetRoles: [] }),
    ).toThrow(expect.objectContaining({ code: 'separation_of_duties' }));
    expect(() =>
      assertRoleRequestAllowed({ ...base, action: 'grant', targetRoles: ['Admin'] }),
    ).toThrow(expect.objectContaining({ code: 'invalid_state_transition' }));
    expect(() => assertRoleRequestAllowed({ ...base, action: 'revoke', targetRoles: [] })).toThrow(
      expect.objectContaining({ code: 'invalid_state_transition' }),
    );
    expect(() =>
      assertRoleRequestAllowed({ ...base, action: 'grant', targetRoles: [] }),
    ).not.toThrow();
  });

  it('needs an independent approver and a remaining Super Admin', () => {
    expect(() => assertIndependentApprover('a', 'a')).toThrow(
      expect.objectContaining({ code: 'separation_of_duties' }),
    );
    expect(() => assertIndependentApprover('a', 'b')).not.toThrow();
    expect(() => assertSuperAdminRemains(0)).toThrow(
      expect.objectContaining({ code: 'last_super_admin' }),
    );
    expect(() => assertSuperAdminRemains(1)).not.toThrow();
  });
});

describe('PlatformAuthorizationService', () => {
  const principal = (amr: string[]): AuthenticatedPrincipal => ({
    userId: 'u',
    sessionId: 's',
    audience: 'management',
    authzVersion: 1,
    amr,
    authTime: new Date(),
  });
  const service = (
    options: { enrolled?: boolean; emailVerified?: boolean; roles?: string[] } = {},
  ) =>
    new PlatformAuthorizationService(
      {
        get: async () => ({ id: 'u', emailVerified: options.emailVerified ?? true }),
        activeRoles: async () => options.roles ?? ['Admin'],
      } as unknown as IdentityDirectory,
      { hasActiveFactor: async () => options.enrolled ?? true } as unknown as MfaService,
    );

  it('requires enrollment first, then a multi-factor session', async () => {
    await expect(
      service({ enrolled: false }).authorize(principal(['pwd']), 'accounts.read'),
    ).rejects.toMatchObject({ code: 'mfa_enrollment_required' });
    await expect(service().authorize(principal(['pwd']), 'accounts.read')).rejects.toMatchObject({
      code: 'mfa_required',
    });
    await expect(
      service().authorize(principal(['pwd', 'otp', 'mfa']), 'accounts.read'),
    ).resolves.toEqual(['Admin']);
  });

  it('checks the permission before revealing email or MFA state', async () => {
    await expect(
      service({ roles: [], emailVerified: false, enrolled: false }).authorize(
        principal(['pwd']),
        'accounts.read',
      ),
    ).rejects.toMatchObject({ code: 'forbidden' });
    await expect(
      service({ emailVerified: false }).authorize(principal(['pwd', 'mfa']), 'accounts.read'),
    ).rejects.toMatchObject({ code: 'email_not_verified' });
  });

  it('gives promotions.manage to Admin and Super Admin only, and no Admin-only extra to system permissions', () => {
    expect(hasPlatformPermission([], 'promotions.manage')).toBe(false);
    expect(hasPlatformPermission(['Admin'], 'promotions.manage')).toBe(true);
    expect(hasPlatformPermission(['SuperAdmin'], 'promotions.manage')).toBe(true);
    expect(hasPlatformPermission(['Admin'], 'platform_roles.decide')).toBe(false);
  });

  it('reserves the MFA reset for Super Admins', () => {
    expect(hasPlatformPermission(['Admin'], 'accounts.reset_mfa')).toBe(false);
    expect(hasPlatformPermission(['SuperAdmin'], 'accounts.reset_mfa')).toBe(true);
  });
});

describe('organization permissions', () => {
  it('gives Owners every permission and Staff read access only', () => {
    expect(hasOrganizationPermission('Owner', 'memberships.manage')).toBe(true);
    expect(hasOrganizationPermission('Staff', 'organization.read')).toBe(true);
    expect(hasOrganizationPermission('Staff', 'branches.read')).toBe(true);
    expect(hasOrganizationPermission('Staff', 'branches.manage')).toBe(false);
    expect(hasOrganizationPermission('Staff', 'memberships.read')).toBe(false);
  });

  it('keeps suspended organizations read-only and unable to publish', () => {
    expect(permissionAllowedForStatus('Suspended', 'organization.read')).toBe(true);
    expect(permissionAllowedForStatus('Suspended', 'organization.update')).toBe(false);
    expect(canPublish({ status: 'Approved' })).toBe(true);
    expect(canPublish({ status: 'Suspended' })).toBe(false);
  });

  it('protects Owner memberships and one’s own membership', () => {
    expect(() => assertMembershipManageable('a', { userId: 'b', role: 'Owner' })).toThrow(
      expect.objectContaining({ code: 'forbidden' }),
    );
    expect(() => assertMembershipManageable('a', { userId: 'a', role: 'Staff' })).toThrow(
      expect.objectContaining({ code: 'separation_of_duties' }),
    );
    expect(() => assertMembershipManageable('a', { userId: 'b', role: 'Staff' })).not.toThrow();
  });
});

describe('application lifecycle', () => {
  it.each([
    ['Draft', 'submit', 'PendingReview'],
    ['ChangesRequested', 'submit', 'PendingReview'],
    ['PendingReview', 'approve', 'Approved'],
    ['PendingReview', 'reject', 'Rejected'],
    ['PendingReview', 'request_changes', 'ChangesRequested'],
    ['PendingReview', 'withdraw', 'Withdrawn'],
    ['Draft', 'edit', 'Draft'],
  ] as const)('%s --%s--> %s', (from, action, to) => {
    expect(nextApplicationStatus(from, action)).toBe(to);
  });

  it.each([
    ['Approved', 'withdraw'],
    ['Rejected', 'submit'],
    ['Withdrawn', 'submit'],
    ['Draft', 'approve'],
    ['PendingReview', 'edit'],
    ['ChangesRequested', 'approve'],
  ] as const)('refuses %s --%s-->', (from, action) => {
    expect(() => nextApplicationStatus(from, action)).toThrow(
      expect.objectContaining({ code: 'invalid_state_transition' }),
    );
  });
});

describe('membership lifecycle', () => {
  it('follows Pending, Active, Suspended, Revoked', () => {
    expect(nextMembershipStatus('Pending', 'accept')).toBe('Active');
    expect(nextMembershipStatus('Pending', 'decline')).toBe('Revoked');
    expect(nextMembershipStatus('Active', 'suspend')).toBe('Suspended');
    expect(nextMembershipStatus('Suspended', 'reactivate')).toBe('Active');
    expect(nextMembershipStatus('Suspended', 'revoke')).toBe('Revoked');
    expect(() => nextMembershipStatus('Revoked', 'reactivate')).toThrow();
    expect(() => nextMembershipStatus('Active', 'accept')).toThrow();
  });
});

describe('cursor pagination', () => {
  const rows = [3, 2, 1].map((n) => ({
    id: `00000000-0000-4000-8000-00000000000${n}`,
    createdAt: new Date(`2026-11-30T10:0${n}:00Z`),
  }));

  it('returns a cursor only when another page exists, and positions the next page after it', () => {
    const page = toPage(rows, { limit: 2 }, (row) => row.id);
    expect(page.items).toHaveLength(2);
    expect(page.nextCursor).not.toBeNull();
    const args = pageArgs({ limit: 2, cursor: page.nextCursor! });
    expect(args.take).toBe(3);
    expect(args.where).toEqual({
      OR: [
        { createdAt: { lt: rows[1]!.createdAt } },
        { createdAt: rows[1]!.createdAt, id: { lt: rows[1]!.id } },
      ],
    });
    expect(toPage(rows.slice(0, 2), { limit: 2 }, (row) => row.id).nextCursor).toBeNull();
  });

  it('rejects forged or malformed cursors', () => {
    for (const cursor of ['abc', Buffer.from('["x","y"]').toString('base64url')]) {
      expect(() => pageArgs({ cursor })).toThrow(
        expect.objectContaining({ code: 'invalid_cursor' }),
      );
    }
  });
});

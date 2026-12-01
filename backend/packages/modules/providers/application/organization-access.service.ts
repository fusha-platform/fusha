import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type {
  MembershipRole,
  OrganizationPermission,
  OrganizationType,
} from '../domain/provider-rules';
import {
  hasOrganizationPermission,
  permissionAllowedForStatus,
  ProviderErrors,
} from '../domain/provider-rules';

export interface OrganizationAccess {
  organizationId: string;
  organizationType: OrganizationType;
  membershipId: string;
  role: MembershipRole;
}

/**
 * Organization-scoped authorization (§2.1 items 5 and 11; AUTH-11 register §7). The route's
 * organization id is only a reference: access needs the caller's own Active membership in that
 * organization and a role that holds the permission. Without a membership the answer is
 * `not_found`, so the existence of other organizations is not revealed.
 */
@Injectable()
export class OrganizationAccessService {
  public constructor(private readonly prisma: PrismaService) {}

  public async authorize(
    userId: string,
    organizationId: string,
    permission: OrganizationPermission,
  ): Promise<OrganizationAccess> {
    const membership = await this.prisma.membership.findFirst({
      where: { organizationId, userId, status: 'Active' },
      select: { id: true, role: true, organization: { select: { type: true, status: true } } },
    });
    if (!membership) throw ProviderErrors.notFound();
    if (!hasOrganizationPermission(membership.role, permission)) throw ProviderErrors.forbidden();
    if (!permissionAllowedForStatus(membership.organization.status, permission)) {
      throw ProviderErrors.forbidden('The organization is suspended.');
    }
    return {
      organizationId,
      organizationType: membership.organization.type,
      membershipId: membership.id,
      role: membership.role,
    };
  }
}

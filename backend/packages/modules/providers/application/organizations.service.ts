import { Injectable } from '@nestjs/common';
import { AuditService } from '../../audit';
import { IdentityDirectory } from '../../identity';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import type { Page, PageQuery } from '../../../shared/src/http/pagination';
import { pageArgs, toPage } from '../../../shared/src/http/pagination';
import { OutboxService } from '../../../shared/src/outbox/outbox.service';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type { MembershipAction } from '../domain/provider-rules';
import {
  assertMembershipManageable,
  nextMembershipStatus,
  ProviderErrors,
} from '../domain/provider-rules';
import type { OrganizationAccess } from './organization-access.service';
import { ProviderEmailEvents } from './provider-email-events';
import type { BranchView, MembershipView, MyMembershipView, OrganizationView } from './views';
import { compact } from './views';

export interface OrganizationProfileInput {
  name: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export interface BranchInput {
  name: string;
  phoneNumber?: string;
  country: string;
  city: string;
  area?: string;
  addressLine?: string;
  latitude?: number;
  longitude?: number;
}

const PAST_TENSE: Record<MembershipAction, string> = {
  accept: 'accepted',
  decline: 'declined',
  suspend: 'suspended',
  reactivate: 'reactivated',
  revoke: 'revoked',
};

const isUniqueViolation = (error: unknown): boolean =>
  (error as { code?: unknown }).code === 'P2002';

/**
 * Organization profile, memberships and branches. Every method that takes an
 * `OrganizationAccess` runs after OrganizationAccessService authorized the caller for that
 * organization; child resources are always looked up together with that organization id, so an
 * id from another organization is simply not found (resource-ID substitution).
 */
@Injectable()
export class OrganizationsService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly directory: IdentityDirectory,
    private readonly outbox: OutboxService,
    private readonly audit: AuditService,
  ) {}

  public async get(access: OrganizationAccess): Promise<OrganizationView> {
    return toOrganizationView(
      await this.prisma.organization.findUniqueOrThrow({ where: { id: access.organizationId } }),
    );
  }

  public async updateProfile(
    actorId: string,
    access: OrganizationAccess,
    input: OrganizationProfileInput,
  ): Promise<OrganizationView> {
    return this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.update({
        where: { id: access.organizationId },
        data: {
          name: input.name,
          description: input.description ?? null,
          contactEmail: input.contactEmail ?? null,
          contactPhone: input.contactPhone ?? null,
        },
      });
      await this.audit.record(tx, {
        actor: { type: 'user', userId: actorId },
        action: 'organization.updated',
        targetType: 'organization',
        targetId: organization.id,
      });
      return toOrganizationView(organization);
    });
  }

  public async listMemberships(
    access: OrganizationAccess,
    query: PageQuery,
  ): Promise<Page<MembershipView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.membership.findMany({
      where: { AND: [{ organizationId: access.organizationId }, args.where] },
      take: args.take,
      orderBy: args.orderBy,
    });
    const accounts = await this.directory.getMany(rows.map((row) => row.userId));
    return toPage(rows, query, (row) => {
      const account = accounts.get(row.userId);
      return compact({
        id: row.id,
        organizationId: row.organizationId,
        userId: row.userId,
        email: account?.email ?? null,
        displayName: account?.displayName ?? null,
        role: row.role,
        status: row.status,
        createdAt: row.createdAt,
      });
    });
  }

  /**
   * Invites an existing account as Staff. The membership stays Pending until the invitee accepts
   * (IP-03, register §7). Only Staff can be invited: Owner changes go through ownership transfer.
   */
  public async invite(
    actorId: string,
    access: OrganizationAccess,
    email: string,
  ): Promise<MembershipView> {
    const invitee = await this.directory.findByEmail(email);
    if (!invitee || invitee.accountStatus !== 'Active') throw ProviderErrors.inviteeNotFound();
    try {
      return await this.prisma.$transaction(async (tx) => {
        const membership = await tx.membership.create({
          data: {
            organizationId: access.organizationId,
            userId: invitee.id,
            role: 'Staff',
            status: 'Pending',
            invitedById: actorId,
          },
          include: { organization: { select: { name: true } } },
        });
        await this.outbox.enqueue(tx, {
          type: ProviderEmailEvents.membershipInvited,
          payload: {
            to: invitee.email,
            organizationName: membership.organization.name,
            role: 'Staff',
          },
        });
        await this.audit.record(tx, {
          actor: { type: 'user', userId: actorId },
          action: 'membership.invited',
          targetType: 'membership',
          targetId: membership.id,
          newState: { userId: invitee.id, role: 'Staff', status: 'Pending' },
          metadata: { organizationId: access.organizationId },
        });
        return compact({
          id: membership.id,
          organizationId: membership.organizationId,
          userId: membership.userId,
          email: invitee.email,
          displayName: invitee.displayName,
          role: membership.role,
          status: membership.status,
          createdAt: membership.createdAt,
        });
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw ProviderErrors.membershipExists();
      throw error;
    }
  }

  /** Suspend, reactivate or revoke a Staff membership of the caller's organization. */
  public async changeMembership(
    actorId: string,
    access: OrganizationAccess,
    membershipId: string,
    action: Extract<MembershipAction, 'suspend' | 'reactivate' | 'revoke'>,
  ): Promise<MembershipView> {
    return this.prisma.$transaction(async (tx) => {
      const membership = await this.lockMembership(tx, membershipId, {
        organizationId: access.organizationId,
      });
      assertMembershipManageable(actorId, membership);
      return this.transition(tx, actorId, membership, action);
    });
  }

  /** The caller's own memberships in every organization, for the context switcher (AUTH-11). */
  public async listMine(userId: string, query: PageQuery): Promise<Page<MyMembershipView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.membership.findMany({
      where: { AND: [{ userId, status: { not: 'Revoked' } }, args.where] },
      include: { organization: { select: { id: true, type: true, name: true, status: true } } },
      take: args.take,
      orderBy: args.orderBy,
    });
    return toPage(rows, query, (row) => ({
      id: row.id,
      role: row.role,
      status: row.status,
      organization: row.organization,
      createdAt: row.createdAt,
    }));
  }

  /** Accepting needs a verified email, like every other step into provider access (D-A2). */
  public async respondToInvitation(
    userId: string,
    membershipId: string,
    action: 'accept' | 'decline',
  ): Promise<MembershipView> {
    if (action === 'accept') {
      const account = await this.directory.get(userId);
      if (!account?.emailVerified) throw ProviderErrors.emailNotVerified();
    }
    return this.prisma.$transaction(async (tx) => {
      const membership = await this.lockMembership(tx, membershipId, { userId });
      return this.transition(tx, userId, membership, action);
    });
  }

  public async listBranches(
    access: OrganizationAccess,
    query: PageQuery,
  ): Promise<Page<BranchView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.branch.findMany({
      where: { AND: [{ organizationId: access.organizationId }, args.where] },
      take: args.take,
      orderBy: args.orderBy,
    });
    return toPage(rows, query, toBranchView);
  }

  /** Whether the branch is an Active branch of the organization. Used by modules that attach a branch to their records. */
  public async hasActiveBranch(organizationId: string, branchId: string): Promise<boolean> {
    const branch = await this.prisma.branch.findFirst({
      where: { id: branchId, organizationId, status: 'Active' },
      select: { id: true },
    });
    return branch !== null;
  }

  public async createBranch(
    actorId: string,
    access: OrganizationAccess,
    input: BranchInput,
  ): Promise<BranchView> {
    if (access.organizationType !== 'Business') throw ProviderErrors.branchesNotSupported();
    return this.prisma.$transaction(async (tx) => {
      const branch = await tx.branch.create({
        data: { organizationId: access.organizationId, ...input },
      });
      await this.audit.record(tx, {
        actor: { type: 'user', userId: actorId },
        action: 'branch.created',
        targetType: 'branch',
        targetId: branch.id,
        metadata: { organizationId: access.organizationId },
      });
      return toBranchView(branch);
    });
  }

  public async updateBranch(
    actorId: string,
    access: OrganizationAccess,
    branchId: string,
    input: BranchInput,
  ): Promise<BranchView> {
    return this.writeBranch(actorId, access, branchId, 'branch.updated', () => ({
      name: input.name,
      phoneNumber: input.phoneNumber ?? null,
      country: input.country,
      city: input.city,
      area: input.area ?? null,
      addressLine: input.addressLine ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    }));
  }

  /** Owners switch a branch between Active and Inactive. Suspended is a platform decision. */
  public async setBranchActive(
    actorId: string,
    access: OrganizationAccess,
    branchId: string,
    active: boolean,
  ): Promise<BranchView> {
    return this.writeBranch(
      actorId,
      access,
      branchId,
      active ? 'branch.activated' : 'branch.deactivated',
      (current) => {
        if (current !== (active ? 'Inactive' : 'Active')) {
          throw ProviderErrors.invalidState(
            `A ${current} branch cannot be ${active ? 'activated' : 'deactivated'}.`,
          );
        }
        return { status: active ? 'Active' : 'Inactive' };
      },
    );
  }

  private async writeBranch(
    actorId: string,
    access: OrganizationAccess,
    branchId: string,
    action: string,
    change: (currentStatus: BranchView['status']) => Prisma.BranchUpdateInput,
  ): Promise<BranchView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.branch.findFirst({
        where: { id: branchId, organizationId: access.organizationId },
      });
      if (!current) throw ProviderErrors.notFound();
      const branch = await tx.branch.update({
        where: { id: branchId },
        data: change(current.status),
      });
      await this.audit.record(tx, {
        actor: { type: 'user', userId: actorId },
        action,
        targetType: 'branch',
        targetId: branchId,
        previousState: { status: current.status },
        newState: { status: branch.status },
        metadata: { organizationId: access.organizationId },
      });
      return toBranchView(branch);
    });
  }

  private async lockMembership(
    tx: Prisma.TransactionClient,
    membershipId: string,
    scope: { organizationId: string } | { userId: string },
  ) {
    await tx.$queryRaw`SELECT 1 FROM memberships WHERE id = ${membershipId}::uuid FOR UPDATE`;
    const membership = await tx.membership.findFirst({ where: { id: membershipId, ...scope } });
    if (!membership) throw ProviderErrors.notFound();
    return membership;
  }

  /** Applies a membership transition, bumps the member's `authz_ver` and records the audit entry. */
  private async transition(
    tx: Prisma.TransactionClient,
    actorId: string,
    membership: Awaited<ReturnType<OrganizationsService['lockMembership']>>,
    action: MembershipAction,
  ): Promise<MembershipView> {
    const status = nextMembershipStatus(membership.status, action);
    const updated = await tx.membership.update({ where: { id: membership.id }, data: { status } });
    await this.directory.bumpAuthorizationVersion(tx, membership.userId);
    await this.audit.record(tx, {
      actor: { type: 'user', userId: actorId },
      action: `membership.${PAST_TENSE[action]}`,
      targetType: 'membership',
      targetId: membership.id,
      previousState: { status: membership.status },
      newState: { status },
      metadata: { organizationId: membership.organizationId },
    });
    const account = await this.directory.get(membership.userId, tx);
    return compact({
      id: updated.id,
      organizationId: updated.organizationId,
      userId: updated.userId,
      email: account?.email ?? null,
      displayName: account?.displayName ?? null,
      role: updated.role,
      status: updated.status,
      createdAt: updated.createdAt,
    });
  }
}

function toOrganizationView(row: {
  id: string;
  type: 'Business' | 'Organizer';
  name: string;
  description: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  status: 'Approved' | 'Suspended';
  createdAt: Date;
}): OrganizationView {
  return compact({
    id: row.id,
    type: row.type,
    name: row.name,
    description: row.description,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    status: row.status,
    createdAt: row.createdAt,
  });
}

function toBranchView(row: {
  id: string;
  organizationId: string;
  name: string;
  phoneNumber: string | null;
  country: string;
  city: string;
  area: string | null;
  addressLine: string | null;
  latitude: number | null;
  longitude: number | null;
  status: 'Active' | 'Inactive' | 'Suspended';
  createdAt: Date;
}): BranchView {
  return compact({
    id: row.id,
    organizationId: row.organizationId,
    name: row.name,
    phoneNumber: row.phoneNumber,
    country: row.country,
    city: row.city,
    area: row.area,
    addressLine: row.addressLine,
    latitude: row.latitude,
    longitude: row.longitude,
    status: row.status,
    createdAt: row.createdAt,
  });
}

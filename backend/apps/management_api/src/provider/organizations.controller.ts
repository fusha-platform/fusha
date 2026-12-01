import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  BranchView,
  MembershipView,
  OrganizationAccess,
  OrganizationView,
} from '../../../../packages/modules/providers';
import { OrganizationsService } from '../../../../packages/modules/providers';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { PageQuery } from '../../../../packages/shared/src/http/pagination';
import { BranchInput } from './dto/branch-input.dto';
import { InviteMemberRequest } from './dto/invite-member-request.dto';
import { OrganizationProfileInput } from './dto/organization-profile-input.dto';
import {
  CurrentOrganization,
  OrganizationPermissionGuard,
  RequireOrganizationPermission,
} from './organization-permission.guard';

/**
 * Provider Dashboard routes for one organization, under `/api/v1/management/providers/{organizationId}`
 * (AUTH-11, register §7). Every handler declares its permission; the guard resolves the caller's
 * membership before the handler runs. Contracts: management/paths/organizations.yaml and
 * organization-memberships.yaml.
 */
@ApiBearerAuth()
@UseGuards(OrganizationPermissionGuard)
@Controller(':organizationId')
export class OrganizationsController {
  public constructor(private readonly organizations: OrganizationsService) {}

  @Get()
  @ApiTags('organizations')
  @RequireOrganizationPermission('organization.read')
  @ApiOperation({ operationId: 'getOrganization', summary: 'The organization profile' })
  public get(@CurrentOrganization() access: OrganizationAccess): Promise<OrganizationView> {
    return this.organizations.get(access);
  }

  @Put()
  @ApiTags('organizations')
  @RequireOrganizationPermission('organization.update')
  @ApiOperation({ operationId: 'updateOrganization', summary: 'Replace the organization profile' })
  public update(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Body() body: OrganizationProfileInput,
  ): Promise<OrganizationView> {
    return this.organizations.updateProfile(principal.userId, access, body);
  }

  @Get('branches')
  @ApiTags('organizations')
  @RequireOrganizationPermission('branches.read')
  @ApiOperation({ operationId: 'listBranches', summary: 'Branches of the organization' })
  public listBranches(
    @CurrentOrganization() access: OrganizationAccess,
    @Query() query: PageQuery,
  ): Promise<Page<BranchView>> {
    return this.organizations.listBranches(access, query);
  }

  @Post('branches')
  @ApiTags('organizations')
  @RequireOrganizationPermission('branches.manage')
  @ApiOperation({ operationId: 'createBranch', summary: 'Add a branch' })
  public createBranch(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Body() body: BranchInput,
  ): Promise<BranchView> {
    return this.organizations.createBranch(principal.userId, access, body);
  }

  @Put('branches/:branchId')
  @ApiTags('organizations')
  @RequireOrganizationPermission('branches.manage')
  @ApiOperation({ operationId: 'updateBranch', summary: "Replace a branch's details" })
  public updateBranch(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @Body() body: BranchInput,
  ): Promise<BranchView> {
    return this.organizations.updateBranch(principal.userId, access, branchId, body);
  }

  @Post('branches/:branchId/activate')
  @HttpCode(HttpStatus.OK)
  @ApiTags('organizations')
  @RequireOrganizationPermission('branches.manage')
  @ApiOperation({ operationId: 'activateBranch', summary: 'Inactive to Active' })
  public activateBranch(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('branchId', ParseUUIDPipe) branchId: string,
  ): Promise<BranchView> {
    return this.organizations.setBranchActive(principal.userId, access, branchId, true);
  }

  @Post('branches/:branchId/deactivate')
  @HttpCode(HttpStatus.OK)
  @ApiTags('organizations')
  @RequireOrganizationPermission('branches.manage')
  @ApiOperation({ operationId: 'deactivateBranch', summary: 'Active to Inactive' })
  public deactivateBranch(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('branchId', ParseUUIDPipe) branchId: string,
  ): Promise<BranchView> {
    return this.organizations.setBranchActive(principal.userId, access, branchId, false);
  }

  @Get('memberships')
  @ApiTags('memberships')
  @RequireOrganizationPermission('memberships.read')
  @ApiOperation({ operationId: 'listOrganizationMemberships', summary: 'Members and invitations' })
  public listMemberships(
    @CurrentOrganization() access: OrganizationAccess,
    @Query() query: PageQuery,
  ): Promise<Page<MembershipView>> {
    return this.organizations.listMemberships(access, query);
  }

  @Post('memberships')
  @ApiTags('memberships')
  @RequireOrganizationPermission('memberships.manage')
  @ApiOperation({ operationId: 'inviteMember', summary: 'Invite an existing account as Staff' })
  public invite(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Body() body: InviteMemberRequest,
  ): Promise<MembershipView> {
    return this.organizations.invite(principal.userId, access, body.email);
  }

  @Post('memberships/:membershipId/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiTags('memberships')
  @RequireOrganizationPermission('memberships.manage')
  @ApiOperation({ operationId: 'suspendMembership', summary: 'Active to Suspended' })
  public suspend(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
  ): Promise<MembershipView> {
    return this.organizations.changeMembership(principal.userId, access, membershipId, 'suspend');
  }

  @Post('memberships/:membershipId/reactivate')
  @HttpCode(HttpStatus.OK)
  @ApiTags('memberships')
  @RequireOrganizationPermission('memberships.manage')
  @ApiOperation({ operationId: 'reactivateMembership', summary: 'Suspended to Active' })
  public reactivate(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
  ): Promise<MembershipView> {
    return this.organizations.changeMembership(
      principal.userId,
      access,
      membershipId,
      'reactivate',
    );
  }

  @Post('memberships/:membershipId/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiTags('memberships')
  @RequireOrganizationPermission('memberships.manage')
  @ApiOperation({ operationId: 'revokeMembership', summary: 'Revoke a membership' })
  public revoke(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
  ): Promise<MembershipView> {
    return this.organizations.changeMembership(principal.userId, access, membershipId, 'revoke');
  }
}

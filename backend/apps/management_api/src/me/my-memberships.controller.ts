import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { MembershipView, MyMembershipView } from '../../../../packages/modules/providers';
import { OrganizationsService } from '../../../../packages/modules/providers';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { PageQuery } from '../../../../packages/shared/src/http/pagination';

/**
 * The caller's own memberships across organizations (contract: management/paths/my-memberships.yaml).
 * Shared by both dashboards: it feeds the provider context switcher (AUTH-11).
 */
@ApiBearerAuth()
@Controller('me/memberships')
export class MyMembershipsController {
  public constructor(private readonly organizations: OrganizationsService) {}

  @Get()
  @ApiTags('identity')
  @ApiOperation({ operationId: 'listMyMemberships', summary: "The caller's memberships" })
  public list(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: PageQuery,
  ): Promise<Page<MyMembershipView>> {
    return this.organizations.listMine(principal.userId, query);
  }

  @Post(':membershipId/accept')
  @HttpCode(HttpStatus.OK)
  @ApiTags('memberships')
  @ApiOperation({ operationId: 'acceptMembershipInvitation', summary: 'Accept an invitation' })
  public accept(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
  ): Promise<MembershipView> {
    return this.organizations.respondToInvitation(principal.userId, membershipId, 'accept');
  }

  @Post(':membershipId/decline')
  @HttpCode(HttpStatus.OK)
  @ApiTags('memberships')
  @ApiOperation({ operationId: 'declineMembershipInvitation', summary: 'Decline an invitation' })
  public decline(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
  ): Promise<MembershipView> {
    return this.organizations.respondToInvitation(principal.userId, membershipId, 'decline');
  }
}

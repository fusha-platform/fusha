import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { RoleRequestView } from '../../../../packages/modules/identity';
import { PlatformAdministrationService } from '../../../../packages/modules/identity';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { CreatePlatformRoleRequest } from './dto/create-platform-role-request.dto';
import { RoleRequestQuery } from './dto/role-request-query.dto';
import { PlatformPermissionGuard, RequirePlatformPermission } from './platform-permission.guard';

/**
 * Platform role changes with independent prior approval (ADR-0003 items 5 to 7; contract:
 * management/paths/admin.yaml). Roles never change without a second Super Admin.
 */
@ApiTags('platform-administration')
@ApiBearerAuth()
@UseGuards(PlatformPermissionGuard)
@Controller('platform-role-requests')
export class PlatformRolesController {
  public constructor(private readonly administration: PlatformAdministrationService) {}

  @Get()
  @RequirePlatformPermission('platform_roles.decide')
  @ApiOperation({ operationId: 'listPlatformRoleRequests', summary: 'Platform role requests' })
  public list(@Query() query: RoleRequestQuery): Promise<Page<RoleRequestView>> {
    const { status, ...page } = query;
    return this.administration.listRoleRequests(status, page);
  }

  @Post()
  @RequirePlatformPermission('platform_roles.request')
  @ApiOperation({ operationId: 'createPlatformRoleRequest', summary: 'Request a role change' })
  public create(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: CreatePlatformRoleRequest,
  ): Promise<RoleRequestView> {
    return this.administration.requestRoleChange(principal.userId, body);
  }

  @Post(':requestId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePlatformPermission('platform_roles.decide')
  @ApiOperation({ operationId: 'approvePlatformRoleRequest', summary: 'Approve a role request' })
  public approve(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ): Promise<RoleRequestView> {
    return this.administration.approveRoleRequest(principal.userId, requestId);
  }

  @Post(':requestId/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePlatformPermission('platform_roles.decide')
  @ApiOperation({ operationId: 'rejectPlatformRoleRequest', summary: 'Reject a role request' })
  public reject(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ): Promise<RoleRequestView> {
    return this.administration.rejectRoleRequest(principal.userId, requestId);
  }

  @Post(':requestId/cancel')
  @HttpCode(HttpStatus.OK)
  @RequirePlatformPermission('platform_roles.request')
  @ApiOperation({ operationId: 'cancelPlatformRoleRequest', summary: 'Cancel a role request' })
  public cancel(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ): Promise<RoleRequestView> {
    return this.administration.cancelRoleRequest(principal.userId, requestId);
  }
}

import {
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
import type { AdminUserView } from '../../../../packages/modules/identity';
import { PlatformAdministrationService } from '../../../../packages/modules/identity';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import { FindUsersQuery } from './dto/find-users-query.dto';
import { PlatformPermissionGuard, RequirePlatformPermission } from './platform-permission.guard';

/** Account lookup and account state (contract: management/paths/admin.yaml). */
@ApiTags('platform-administration')
@ApiBearerAuth()
@UseGuards(PlatformPermissionGuard)
@Controller('users')
export class AccountsController {
  public constructor(private readonly administration: PlatformAdministrationService) {}

  @Get()
  @RequirePlatformPermission('accounts.read')
  @ApiOperation({ operationId: 'findUsers', summary: 'Find an account by exact email' })
  public async find(@Query() query: FindUsersQuery): Promise<{ items: AdminUserView[] }> {
    return { items: await this.administration.findUsers(query.email) };
  }

  @Get(':userId')
  @RequirePlatformPermission('accounts.read')
  @ApiOperation({ operationId: 'getUser', summary: 'One account with its platform roles' })
  public get(@Param('userId', ParseUUIDPipe) userId: string): Promise<AdminUserView> {
    return this.administration.getUser(userId);
  }

  @Post(':userId/suspend')
  @HttpCode(HttpStatus.OK)
  @RequirePlatformPermission('accounts.manage_status')
  @ApiOperation({ operationId: 'suspendAccount', summary: 'Suspend an account' })
  public suspend(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<AdminUserView> {
    return this.administration.changeAccountStatus(principal.userId, userId, 'Suspended');
  }

  @Post(':userId/disable')
  @HttpCode(HttpStatus.OK)
  @RequirePlatformPermission('accounts.manage_status')
  @ApiOperation({ operationId: 'disableAccount', summary: 'Disable an account' })
  public disable(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<AdminUserView> {
    return this.administration.changeAccountStatus(principal.userId, userId, 'Disabled');
  }

  @Post(':userId/mfa/reset')
  @HttpCode(HttpStatus.OK)
  @RequirePlatformPermission('accounts.reset_mfa')
  @ApiOperation({ operationId: 'resetUserMfa', summary: "Reset an account's authenticator" })
  public resetMfa(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<AdminUserView> {
    return this.administration.resetMfa(principal.userId, userId);
  }

  @Post(':userId/reactivate')
  @HttpCode(HttpStatus.OK)
  @RequirePlatformPermission('accounts.manage_status')
  @ApiOperation({ operationId: 'reactivateAccount', summary: 'Explicitly reactivate an account' })
  public reactivate(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<AdminUserView> {
    return this.administration.changeAccountStatus(principal.userId, userId, 'Active');
  }
}

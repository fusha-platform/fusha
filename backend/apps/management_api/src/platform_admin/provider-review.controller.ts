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
import type { ProviderApplicationView } from '../../../../packages/modules/providers';
import { ProviderApplicationsService } from '../../../../packages/modules/providers';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { RequestChangesRequest } from './dto/request-changes-request.dto';
import { ReviewNotesRequest } from './dto/review-notes-request.dto';
import { ReviewQueueQuery } from './dto/review-queue-query.dto';
import { PlatformPermissionGuard, RequirePlatformPermission } from './platform-permission.guard';

/** Provider application review (contract: management/paths/admin.yaml). */
@ApiTags('platform-administration')
@ApiBearerAuth()
@UseGuards(PlatformPermissionGuard)
@RequirePlatformPermission('provider_applications.review')
@Controller('provider-applications')
export class ProviderReviewController {
  public constructor(private readonly applications: ProviderApplicationsService) {}

  @Get()
  @ApiOperation({ operationId: 'listProviderApplicationsForReview', summary: 'The review queue' })
  public list(@Query() query: ReviewQueueQuery): Promise<Page<ProviderApplicationView>> {
    const { status, ...page } = query;
    return this.applications.listForReview(status, page);
  }

  @Get(':applicationId')
  @ApiOperation({ operationId: 'getProviderApplicationForReview', summary: 'One application' })
  public get(
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
  ): Promise<ProviderApplicationView> {
    return this.applications.getForReview(applicationId);
  }

  @Post(':applicationId/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'approveProviderApplication', summary: 'Approve the application' })
  public approve(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
  ): Promise<ProviderApplicationView> {
    return this.applications.approve(principal.userId, applicationId);
  }

  @Post(':applicationId/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'rejectProviderApplication', summary: 'Reject the application' })
  public reject(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
    @Body() body: ReviewNotesRequest,
  ): Promise<ProviderApplicationView> {
    return this.applications.reject(principal.userId, applicationId, body.notes);
  }

  @Post(':applicationId/request-changes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'requestProviderApplicationChanges',
    summary: 'Ask the applicant for changes',
  })
  public requestChanges(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
    @Body() body: RequestChangesRequest,
  ): Promise<ProviderApplicationView> {
    return this.applications.requestChanges(principal.userId, applicationId, body.notes);
  }
}

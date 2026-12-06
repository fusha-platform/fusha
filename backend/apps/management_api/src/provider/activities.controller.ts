import {
  Body,
  Controller,
  Delete,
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
  ActivityVersionView,
  ActivityView,
  PublicationReadinessView,
} from '../../../../packages/modules/catalog';
import { ActivitiesService } from '../../../../packages/modules/catalog';
import type { OrganizationAccess } from '../../../../packages/modules/providers';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import { AcceptedLanguages } from '../../../../packages/shared/src/http/accept-language';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { PageQuery } from '../../../../packages/shared/src/http/pagination';
import { ActivityMediaInput } from './dto/activity-media-input.dto';
import { ActivityDraftInput } from './dto/activity-draft-input.dto';
import { ActivityLocationInput } from './dto/activity-location-input.dto';
import { LocalizedContentInput } from './dto/localized-content-input.dto';
import { PrimaryCategoryInput } from './dto/primary-category-input.dto';
import {
  CurrentOrganization,
  OrganizationPermissionGuard,
  RequireOrganizationPermission,
} from './organization-permission.guard';

/**
 * Provider Dashboard activity drafts, under
 * `/api/v1/management/providers/{organizationId}/activities`. Every handler declares its
 * permission; the guard resolves the caller's membership before the handler runs. Category names
 * follow `Accept-Language`. Contract: management/paths/activities.yaml.
 */
@ApiBearerAuth()
@ApiTags('activities')
@UseGuards(OrganizationPermissionGuard)
@Controller(':organizationId/activities')
export class ActivitiesController {
  public constructor(private readonly activities: ActivitiesService) {}

  @Get()
  @RequireOrganizationPermission('activities.read')
  @ApiOperation({ operationId: 'listActivities', summary: 'Activities of the organization' })
  public list(
    @CurrentOrganization() access: OrganizationAccess,
    @Query() query: PageQuery,
    @AcceptedLanguages() languages: string[],
  ): Promise<Page<ActivityView>> {
    return this.activities.list(access, query, languages);
  }

  @Post()
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'createActivity', summary: 'Start an activity draft' })
  public create(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Body() body: ActivityDraftInput,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.create(principal.userId, access, body.localizations, languages);
  }

  @Get(':activityId')
  @RequireOrganizationPermission('activities.read')
  @ApiOperation({ operationId: 'getActivity', summary: 'An activity with its newest content' })
  public get(
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.get(access, activityId, languages);
  }

  @Put(':activityId/localizations/:locale')
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({
    operationId: 'updateActivityLocalization',
    summary: "Replace one locale's draft content",
  })
  public updateLocalization(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @Param('locale') locale: string,
    @Body() body: LocalizedContentInput,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.updateLocalization(
      principal.userId,
      access,
      activityId,
      locale,
      body,
      languages,
    );
  }

  @Put(':activityId/categories/primary')
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'setActivityPrimaryCategory', summary: 'Set the Primary Category' })
  public setPrimaryCategory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @Body() body: PrimaryCategoryInput,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.changeCategories(
      principal.userId,
      access,
      activityId,
      { kind: 'setPrimary', categoryId: body.categoryId },
      languages,
    );
  }

  @Delete(':activityId/categories/primary')
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({
    operationId: 'removeActivityPrimaryCategory',
    summary: 'Remove the Primary Category',
  })
  public removePrimaryCategory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.changeCategories(
      principal.userId,
      access,
      activityId,
      { kind: 'removePrimary' },
      languages,
    );
  }

  @Put(':activityId/categories/secondary/:categoryId')
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({
    operationId: 'addActivitySecondaryCategory',
    summary: 'Add a Secondary Category',
  })
  public addSecondaryCategory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.changeCategories(
      principal.userId,
      access,
      activityId,
      { kind: 'addSecondary', categoryId },
      languages,
    );
  }

  @Delete(':activityId/categories/secondary/:categoryId')
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({
    operationId: 'removeActivitySecondaryCategory',
    summary: 'Remove a Secondary Category',
  })
  public removeSecondaryCategory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.changeCategories(
      principal.userId,
      access,
      activityId,
      { kind: 'removeSecondary', categoryId },
      languages,
    );
  }

  @Put(':activityId/location')
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'setActivityLocation', summary: 'Set or clear the branch' })
  public setLocation(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @Body() body: ActivityLocationInput,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.setLocation(
      principal.userId,
      access,
      activityId,
      body.branchId,
      languages,
    );
  }

  @Put(':activityId/media')
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'setActivityMedia', summary: 'Replace the media gallery' })
  public setMedia(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @Body() body: ActivityMediaInput,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.setMedia(principal.userId, access, activityId, body.items, languages);
  }

  @Post(':activityId/submit')
  @HttpCode(HttpStatus.OK)
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'submitActivity', summary: 'Submit a draft for publication' })
  public submit(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.submit(principal.userId, access, activityId, languages);
  }

  @Post(':activityId/publish')
  @HttpCode(HttpStatus.OK)
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'publishActivity', summary: 'Publish to customers' })
  public publish(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.publish(principal.userId, access, activityId, languages);
  }

  @Post(':activityId/unpublish')
  @HttpCode(HttpStatus.OK)
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'unpublishActivity', summary: 'Withdraw from customers' })
  public unpublish(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<ActivityView> {
    return this.activities.unpublish(principal.userId, access, activityId, languages);
  }

  @Get(':activityId/publication-readiness')
  @RequireOrganizationPermission('activities.read')
  @ApiOperation({
    operationId: 'getActivityPublicationReadiness',
    summary: 'Whether the activity meets every publication requirement',
  })
  public publicationReadiness(
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
  ): Promise<PublicationReadinessView> {
    return this.activities.publicationReadiness(access, activityId);
  }

  @Get(':activityId/versions')
  @RequireOrganizationPermission('activities.read')
  @ApiOperation({ operationId: 'listActivityVersions', summary: 'Version history, newest first' })
  public listVersions(
    @CurrentOrganization() access: OrganizationAccess,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @Query() query: PageQuery,
    @AcceptedLanguages() languages: string[],
  ): Promise<Page<ActivityVersionView>> {
    return this.activities.listVersions(access, activityId, query, languages);
  }
}

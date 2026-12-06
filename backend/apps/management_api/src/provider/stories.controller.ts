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
import type { StoryView } from '../../../../packages/modules/catalog';
import { StoriesService } from '../../../../packages/modules/catalog';
import type { OrganizationAccess } from '../../../../packages/modules/providers';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { PageQuery } from '../../../../packages/shared/src/http/pagination';
import { CreateStoryRequest } from './dto/create-story-request.dto';
import { StoryContentInput } from '../shared/dto/story-content-input.dto';
import {
  CurrentOrganization,
  OrganizationPermissionGuard,
  RequireOrganizationPermission,
} from './organization-permission.guard';

/**
 * Stories of the organization's activities, under
 * `/api/v1/management/providers/{organizationId}/stories`. Contract: management/paths/stories.yaml.
 */
@ApiBearerAuth()
@ApiTags('stories')
@UseGuards(OrganizationPermissionGuard)
@Controller(':organizationId/stories')
export class StoriesController {
  public constructor(private readonly stories: StoriesService) {}

  @Get()
  @RequireOrganizationPermission('activities.read')
  @ApiOperation({ operationId: 'listStories', summary: 'Stories of the organization' })
  public list(
    @CurrentOrganization() access: OrganizationAccess,
    @Query() query: PageQuery,
  ): Promise<Page<StoryView>> {
    return this.stories.list(access, query);
  }

  @Post()
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'createStory', summary: 'Create a draft story for an activity' })
  public create(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Body() body: CreateStoryRequest,
  ): Promise<StoryView> {
    const { activityId, ...content } = body;
    return this.stories.create(principal.userId, access, activityId, content);
  }

  @Get(':storyId')
  @RequireOrganizationPermission('activities.read')
  @ApiOperation({ operationId: 'getStory', summary: 'A story with its items' })
  public get(
    @CurrentOrganization() access: OrganizationAccess,
    @Param('storyId', ParseUUIDPipe) storyId: string,
  ): Promise<StoryView> {
    return this.stories.get(access, storyId);
  }

  @Put(':storyId')
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'updateStory', summary: 'Replace a story and its items' })
  public update(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('storyId', ParseUUIDPipe) storyId: string,
    @Body() body: StoryContentInput,
  ): Promise<StoryView> {
    return this.stories.update(principal.userId, access, storyId, body);
  }

  @Post(':storyId/publish')
  @HttpCode(HttpStatus.OK)
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'publishStory', summary: 'Show the story to customers' })
  public publish(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('storyId', ParseUUIDPipe) storyId: string,
  ): Promise<StoryView> {
    return this.stories.publish(principal.userId, access, storyId);
  }

  @Post(':storyId/unpublish')
  @HttpCode(HttpStatus.OK)
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'unpublishStory', summary: 'Withdraw the story from customers' })
  public unpublish(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Param('storyId', ParseUUIDPipe) storyId: string,
  ): Promise<StoryView> {
    return this.stories.unpublish(principal.userId, access, storyId);
  }
}

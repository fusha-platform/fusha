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
import type { BannerView, MediaAssetView, StoryView } from '../../../../packages/modules/catalog';
import { BannersService, MediaService, StoriesService } from '../../../../packages/modules/catalog';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { PageQuery } from '../../../../packages/shared/src/http/pagination';
import { MediaAssetInput } from '../shared/dto/media-asset-input.dto';
import { StoryContentInput } from '../shared/dto/story-content-input.dto';
import { BannerRequest, ReorderRequest } from './dto/banner-request.dto';
import { PlatformStoryRequest } from './dto/platform-story-request.dto';
import { PlatformPermissionGuard, RequirePlatformPermission } from './platform-permission.guard';

/**
 * Platform promotional content under `/api/v1/management/admin`: platform media, home banners and
 * platform-wide stories. Needs the platform permission `promotions.manage` (Admin and Super Admin).
 * It grants nothing in any organization. Contract: management/paths/promotions.yaml.
 */
@ApiBearerAuth()
@ApiTags('platform-promotions')
@UseGuards(PlatformPermissionGuard)
@RequirePlatformPermission('promotions.manage')
@Controller()
export class PromotionsController {
  public constructor(
    private readonly media: MediaService,
    private readonly stories: StoriesService,
    private readonly banners: BannersService,
  ) {}

  @Get('media')
  @ApiOperation({ operationId: 'listPlatformMedia', summary: 'Platform media assets' })
  public listMedia(@Query() query: PageQuery): Promise<Page<MediaAssetView>> {
    return this.media.listPlatform(query);
  }

  @Post('media')
  @ApiOperation({ operationId: 'registerPlatformMedia', summary: 'Register platform media' })
  public registerMedia(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: MediaAssetInput,
  ): Promise<MediaAssetView> {
    return this.media.registerPlatform(principal.userId, body);
  }

  @Get('banners')
  @ApiOperation({ operationId: 'listPlatformBanners', summary: 'Platform banners' })
  public listBanners(@Query() query: PageQuery): Promise<Page<BannerView>> {
    return this.banners.list(query);
  }

  @Post('banners')
  @ApiOperation({ operationId: 'createPlatformBanner', summary: 'Create a draft banner' })
  public createBanner(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: BannerRequest,
  ): Promise<BannerView> {
    return this.banners.create(principal.userId, body);
  }

  @Put('banners/order')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'reorderPlatformBanners', summary: 'Set the order of banners' })
  public reorderBanners(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: ReorderRequest,
  ): Promise<void> {
    return this.banners.reorder(principal.userId, body.ids);
  }

  @Get('banners/:bannerId')
  @ApiOperation({ operationId: 'getPlatformBanner', summary: 'A banner' })
  public getBanner(@Param('bannerId', ParseUUIDPipe) bannerId: string): Promise<BannerView> {
    return this.banners.get(bannerId);
  }

  @Put('banners/:bannerId')
  @ApiOperation({ operationId: 'updatePlatformBanner', summary: 'Replace a banner' })
  public updateBanner(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('bannerId', ParseUUIDPipe) bannerId: string,
    @Body() body: BannerRequest,
  ): Promise<BannerView> {
    return this.banners.update(principal.userId, bannerId, body);
  }

  @Post('banners/:bannerId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'publishPlatformBanner', summary: 'Show the banner to customers' })
  public publishBanner(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('bannerId', ParseUUIDPipe) bannerId: string,
  ): Promise<BannerView> {
    return this.banners.publish(principal.userId, bannerId);
  }

  @Post('banners/:bannerId/unpublish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'unpublishPlatformBanner',
    summary: 'Withdraw the banner from customers',
  })
  public unpublishBanner(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('bannerId', ParseUUIDPipe) bannerId: string,
  ): Promise<BannerView> {
    return this.banners.unpublish(principal.userId, bannerId);
  }

  @Get('stories')
  @ApiOperation({ operationId: 'listPlatformStories', summary: 'Platform stories' })
  public listStories(@Query() query: PageQuery): Promise<Page<StoryView>> {
    return this.stories.listPlatform(query);
  }

  @Post('stories')
  @ApiOperation({ operationId: 'createPlatformStory', summary: 'Create a draft platform story' })
  public createStory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: PlatformStoryRequest,
  ): Promise<StoryView> {
    const { categoryId, ...content } = body;
    return this.stories.createPlatform(principal.userId, categoryId, content);
  }

  @Put('stories/order')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'reorderPlatformStories', summary: 'Set the order of stories' })
  public reorderStories(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: ReorderRequest,
  ): Promise<void> {
    return this.stories.reorderPlatform(principal.userId, body.ids);
  }

  @Get('stories/:storyId')
  @ApiOperation({ operationId: 'getPlatformStory', summary: 'A platform story with its items' })
  public getStory(@Param('storyId', ParseUUIDPipe) storyId: string): Promise<StoryView> {
    return this.stories.getPlatform(storyId);
  }

  @Put('stories/:storyId')
  @ApiOperation({ operationId: 'updatePlatformStory', summary: 'Replace a platform story' })
  public updateStory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('storyId', ParseUUIDPipe) storyId: string,
    @Body() body: StoryContentInput,
  ): Promise<StoryView> {
    return this.stories.updatePlatform(principal.userId, storyId, body);
  }

  @Post('stories/:storyId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'publishPlatformStory', summary: 'Show the story to customers' })
  public publishStory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('storyId', ParseUUIDPipe) storyId: string,
  ): Promise<StoryView> {
    return this.stories.publishPlatform(principal.userId, storyId);
  }

  @Post('stories/:storyId/unpublish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'unpublishPlatformStory',
    summary: 'Withdraw the story from customers',
  })
  public unpublishStory(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('storyId', ParseUUIDPipe) storyId: string,
  ): Promise<StoryView> {
    return this.stories.unpublishPlatform(principal.userId, storyId);
  }
}

import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { CustomerBannerView, CustomerStoryView } from '../../../packages/modules/catalog';
import { HomeFeedService } from '../../../packages/modules/catalog';
import { Public } from '../../../packages/shared/src/auth/public.decorator';
import { AcceptedLanguages } from '../../../packages/shared/src/http/accept-language';
import type { Page } from '../../../packages/shared/src/http/pagination';
import { PageQuery } from '../../../packages/shared/src/http/pagination';

/** Contract: customer/paths/home-feed.yaml. Text follows `Accept-Language`. */
@ApiTags('home-feed')
@Controller()
export class HomeFeedController {
  public constructor(private readonly feed: HomeFeedService) {}

  @Public()
  @Get('stories')
  @ApiOperation({ operationId: 'listCustomerStories', summary: 'Visible stories with their items' })
  public listStories(
    @Query() query: PageQuery,
    @AcceptedLanguages() languages: string[],
  ): Promise<Page<CustomerStoryView>> {
    return this.feed.listStories(query, languages);
  }

  @Public()
  @Get('stories/:storyId')
  @ApiOperation({ operationId: 'getCustomerStory', summary: 'One visible story' })
  public getStory(
    @Param('storyId', ParseUUIDPipe) storyId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<CustomerStoryView> {
    return this.feed.getStory(storyId, languages);
  }

  @Public()
  @Get('banners')
  @ApiOperation({ operationId: 'listCustomerBanners', summary: 'Active home banners' })
  public listBanners(
    @Query() query: PageQuery,
    @AcceptedLanguages() languages: string[],
  ): Promise<Page<CustomerBannerView>> {
    return this.feed.listBanners(query, languages);
  }
}

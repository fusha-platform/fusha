import { Module } from '@nestjs/common';
import { ProvidersModule } from '../providers';
import { ActivitiesService } from './application/activities.service';
import { BannersService } from './application/banners.service';
import { DiscoveryService } from './application/discovery.service';
import { HomeFeedService } from './application/home-feed.service';
import { MediaService } from './application/media.service';
import { StoriesService } from './application/stories.service';

/**
 * Catalog (Phase 3): provider-owned activities, their append-only version history, the
 * publication lifecycle, media references, stories, home banners and public customer discovery. Authorization comes from the providers module (OrganizationAccessService) before any
 * method here runs; audit records come from the global audit module.
 */
@Module({
  imports: [ProvidersModule],
  providers: [
    ActivitiesService,
    BannersService,
    DiscoveryService,
    HomeFeedService,
    MediaService,
    StoriesService,
  ],
  exports: [
    ActivitiesService,
    BannersService,
    DiscoveryService,
    HomeFeedService,
    MediaService,
    StoriesService,
  ],
})
export class CatalogModule {}

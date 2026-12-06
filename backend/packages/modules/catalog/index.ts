// Public API of the catalog module. Other modules and the API surfaces import only from here.
export { CatalogModule } from './catalog.module';
export { ActivitiesService } from './application/activities.service';
export { BannersService } from './application/banners.service';
export type { BannerInput, BannerView } from './application/banners.service';
export { DiscoveryService } from './application/discovery.service';
export { HomeFeedService } from './application/home-feed.service';
export type {
  CustomerBannerView,
  CustomerStoryView,
  PromotionTargetView,
} from './application/home-feed.service';
export { MediaService } from './application/media.service';
export type {
  ActivityMediaView,
  CustomerMediaView,
  MediaAssetView,
} from './application/media-views';
export { StoriesService } from './application/stories.service';
export type {
  PlatformStoryTarget,
  StoryContentInput,
  StoryItemInput,
  StoryView,
} from './application/stories.service';
export type { MediaAssetInput, MediaType } from './domain/media-rules';
export { MAX_GALLERY_ITEMS, MAX_STORAGE_KEY_LENGTH } from './domain/media-rules';
export type { PublicationStatus } from './domain/story-rules';
export type {
  CustomerActivityView,
  DiscoveryQuery,
  DiscoverySort,
} from './application/discovery.service';
export type {
  ActivityCategoryView,
  ActivityLocalizationView,
  ActivityVersionView,
  ActivityView,
  CategoryChange,
  PublicationReadinessView,
} from './application/activities.service';
export type { ActivityStatus, CategoryStatus, LocalizedContent } from './domain/activity-rules';

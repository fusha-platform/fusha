import { CatalogErrors } from './activity-rules';

export type MediaType = 'Image' | 'Video';

export const MAX_STORAGE_KEY_LENGTH = 512;
export const MAX_GALLERY_ITEMS = 20;

export interface MediaAssetInput {
  type: MediaType;
  storageKey: string;
  mimeType: string;
  byteSize?: number;
  width?: number;
  height?: number;
  durationMs?: number;
  posterStorageKey?: string;
}

/** The key prefix every asset of an organization lives under. */
export const organizationPrefix = (organizationId: string): string =>
  `organizations/${organizationId}/`;

/** The key prefix of platform-owned assets (`organizationId` null), which no organization can use. */
export const PLATFORM_PREFIX = 'platform/';

function assertKey(key: string, prefix: string): void {
  const valid =
    key.length <= MAX_STORAGE_KEY_LENGTH &&
    key.startsWith(prefix) &&
    key.length > prefix.length &&
    !key.split('/').some((part) => part === '' || part === '.' || part === '..') &&
    // eslint-disable-next-line no-control-regex
    !/[\u0000-\u001f\u007f\\]/.test(key);
  if (!valid) {
    throw CatalogErrors.invalidMedia(`A storage key must be a clean path starting with ${prefix}`);
  }
}

/**
 * Checks what the contract cannot: the keys sit under the owner's prefix, the MIME type
 * matches the media type, an image has its dimensions and a video its duration. The storage
 * object itself is not checked; no storage integration exists yet.
 */
export function assertValidAsset(input: MediaAssetInput, prefix: string): void {
  assertKey(input.storageKey, prefix);
  if (input.posterStorageKey !== undefined) {
    if (input.type !== 'Video') {
      throw CatalogErrors.invalidMedia('Only a video has a poster.');
    }
    assertKey(input.posterStorageKey, prefix);
  }
  if (!input.mimeType.toLowerCase().startsWith(input.type === 'Image' ? 'image/' : 'video/')) {
    throw CatalogErrors.invalidMedia('The MIME type does not match the media type.');
  }
  if (input.type === 'Image' && (input.width === undefined || input.height === undefined)) {
    throw CatalogErrors.invalidMedia('An image needs width and height.');
  }
  if (input.type === 'Video' && input.durationMs === undefined) {
    throw CatalogErrors.invalidMedia('A video needs a duration.');
  }
}

export interface GalleryRequest {
  mediaId: string;
  isCover?: boolean;
}

/**
 * The ordered gallery rows for a request. Every id must be an asset of the organization (`owned`
 * maps the organization's asset ids to their type), listed once; at most one is the cover and it
 * must be an image.
 */
export function buildGallery(
  request: readonly GalleryRequest[],
  owned: ReadonlyMap<string, MediaType>,
): { mediaAssetId: string; isCover: boolean }[] {
  if (new Set(request.map((entry) => entry.mediaId)).size !== request.length) {
    throw CatalogErrors.invalidMedia('A media asset can appear in a gallery only once.');
  }
  if (request.filter((entry) => entry.isCover).length > 1) {
    throw CatalogErrors.invalidMedia('A gallery has at most one cover.');
  }
  return request.map((entry) => {
    const type = owned.get(entry.mediaId);
    if (type === undefined) throw CatalogErrors.unknownMedia();
    if (entry.isCover && type !== 'Image') {
      throw CatalogErrors.invalidMedia('The cover must be an image.');
    }
    return { mediaAssetId: entry.mediaId, isCover: entry.isCover === true };
  });
}

/** Whether the window has no end before its start. Open ends are allowed. */
export function assertWindow(startsAt?: Date | null, endsAt?: Date | null): void {
  if (startsAt && endsAt && endsAt <= startsAt) throw CatalogErrors.invalidSchedule();
}

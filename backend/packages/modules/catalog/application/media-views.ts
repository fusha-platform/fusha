import type { MediaAsset } from '../../../shared/src/generated/prisma/client';

/** Management view of a registered asset; matches the `MediaAsset` contract schema. */
export interface MediaAssetView {
  id: string;
  organizationId?: string;
  type: 'Image' | 'Video';
  storageKey: string;
  mimeType: string;
  byteSize?: number;
  width?: number;
  height?: number;
  durationMs?: number;
  posterStorageKey?: string;
  createdAt: Date;
}

/** One gallery entry; the array order is the display order. */
export interface ActivityMediaView {
  isCover: boolean;
  asset: MediaAssetView;
}

/** What customers get to render one image or video. */
export interface CustomerMediaView {
  id: string;
  type: 'Image' | 'Video';
  storageKey: string;
  mimeType: string;
  byteSize?: number;
  width?: number;
  height?: number;
  durationMs?: number;
  posterStorageKey?: string;
}

const optional = <K extends string, V>(key: K, value: V | null): { [P in K]?: V } =>
  (value === null ? {} : { [key]: value }) as { [P in K]?: V };

export function toCustomerMedia(row: MediaAsset): CustomerMediaView {
  return {
    id: row.id,
    type: row.type,
    storageKey: row.storageKey,
    mimeType: row.mimeType,
    ...optional('byteSize', row.byteSize),
    ...optional('width', row.width),
    ...optional('height', row.height),
    ...optional('durationMs', row.durationMs),
    ...optional('posterStorageKey', row.posterStorageKey),
  };
}

export function toMediaAssetView(row: MediaAsset): MediaAssetView {
  return {
    ...toCustomerMedia(row),
    ...optional('organizationId', row.organizationId),
    createdAt: row.createdAt,
  };
}

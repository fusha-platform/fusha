import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { MAX_STORAGE_KEY_LENGTH } from '../../../../../packages/modules/catalog';

export class MediaAssetInput {
  @ApiProperty({ enum: ['Image', 'Video'] })
  @IsIn(['Image', 'Video'])
  type!: 'Image' | 'Video';

  @ApiProperty({
    maxLength: MAX_STORAGE_KEY_LENGTH,
    description:
      'Object key under `organizations/{organizationId}/`. Nothing is uploaded or fetched.',
  })
  @IsString()
  @MaxLength(MAX_STORAGE_KEY_LENGTH)
  storageKey!: string;

  @ApiProperty({ maxLength: 127, example: 'image/jpeg' })
  @IsString()
  @MaxLength(127)
  mimeType!: string;

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2_000_000_000)
  byteSize?: number;

  @ApiPropertyOptional({ minimum: 1, description: 'Required for an image.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100_000)
  width?: number;

  @ApiPropertyOptional({ minimum: 1, description: 'Required for an image.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100_000)
  height?: number;

  @ApiPropertyOptional({ minimum: 1, description: 'Required for a video.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(86_400_000)
  durationMs?: number;

  @ApiPropertyOptional({
    maxLength: MAX_STORAGE_KEY_LENGTH,
    description: 'Still image shown before a video plays. Videos only.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_STORAGE_KEY_LENGTH)
  posterStorageKey?: string;
}

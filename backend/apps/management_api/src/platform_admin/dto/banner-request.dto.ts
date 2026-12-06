import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDate,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const LOCALE_TAG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

export class BannerLocalizationInput {
  @ApiProperty({ maxLength: 35, pattern: LOCALE_TAG.source, example: 'ar-PS' })
  @IsString()
  @MaxLength(35)
  @Matches(LOCALE_TAG)
  locale!: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: 120 })
  @IsOptional()
  @IsString()
  @Length(1, 120)
  title?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: 240 })
  @IsOptional()
  @IsString()
  @Length(1, 240)
  subtitle?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: 40 })
  @IsOptional()
  @IsString()
  @Length(1, 40)
  ctaLabel?: string;
}

export class BannerRequest {
  @ApiProperty({ format: 'uuid', description: 'A platform media asset.' })
  @IsUUID()
  mediaId!: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Exactly one of activityId and categoryId.' })
  @IsOptional()
  @IsUUID()
  activityId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Exactly one of activityId and categoryId.' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ type: [BannerLocalizationInput], maxItems: 50 })
  @IsArray()
  @ArrayMaxSize(50)
  @ArrayUnique((entry: BannerLocalizationInput | null) => entry?.locale)
  @ValidateNested({ each: true })
  @Type(() => BannerLocalizationInput)
  localizations!: BannerLocalizationInput[];

  @ApiPropertyOptional({
    description: 'Lower first; ties are broken by id. Omitted: 0 on create, unchanged on replace.',
  })
  @IsOptional()
  @IsInt()
  @Min(-1_000_000)
  @Max(1_000_000)
  sortOrder?: number;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startsAt?: Date;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endsAt?: Date;
}

export class ReorderRequest {
  @ApiProperty({ type: [String], format: 'uuid', minItems: 1, maxItems: 200 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  ids!: string[];
}

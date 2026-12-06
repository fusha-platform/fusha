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
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { StoryItemInput } from './story-item-input.dto';
import { StoryLocalizationInput } from './story-localization-input.dto';

export class StoryContentInput {
  @ApiProperty({ type: [StoryLocalizationInput], maxItems: 50 })
  @IsArray()
  @ArrayMaxSize(50)
  @ArrayUnique((entry: StoryLocalizationInput | null) => entry?.locale)
  @ValidateNested({ each: true })
  @Type(() => StoryLocalizationInput)
  localizations!: StoryLocalizationInput[];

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

  @ApiProperty({
    type: [StoryItemInput],
    minItems: 1,
    maxItems: 30,
    description: 'In display order.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => StoryItemInput)
  items!: StoryItemInput[];
}

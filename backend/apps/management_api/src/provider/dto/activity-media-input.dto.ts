import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { MAX_GALLERY_ITEMS } from '../../../../../packages/modules/catalog';
import { ActivityMediaItemInput } from './activity-media-item-input.dto';

export class ActivityMediaInput {
  @ApiProperty({
    type: [ActivityMediaItemInput],
    maxItems: MAX_GALLERY_ITEMS,
    description: 'The whole gallery in display order. An empty array clears it.',
  })
  @IsArray()
  @ArrayMaxSize(MAX_GALLERY_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => ActivityMediaItemInput)
  items!: ActivityMediaItemInput[];
}

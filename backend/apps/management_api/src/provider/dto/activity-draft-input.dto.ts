import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, ValidateNested } from 'class-validator';
import { ActivityLocalizationInput } from './activity-localization-input.dto';

export class ActivityDraftInput {
  @ApiProperty({ type: [ActivityLocalizationInput], minItems: 1, maxItems: 50 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ArrayUnique((entry: ActivityLocalizationInput | null) => entry?.locale)
  @ValidateNested({ each: true })
  @Type(() => ActivityLocalizationInput)
  localizations!: ActivityLocalizationInput[];
}

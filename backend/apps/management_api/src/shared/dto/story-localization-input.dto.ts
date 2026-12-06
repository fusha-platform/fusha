import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches, MaxLength } from 'class-validator';

const LOCALE_TAG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

export class StoryLocalizationInput {
  @ApiProperty({ maxLength: 35, pattern: LOCALE_TAG.source, example: 'ar-PS' })
  @IsString()
  @MaxLength(35)
  @Matches(LOCALE_TAG)
  locale!: string;

  @ApiProperty({ minLength: 1, maxLength: 120 })
  @IsString()
  @Length(1, 120)
  title!: string;
}

import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';
import { LocalizedContentInput } from './localized-content-input.dto';

/** BCP 47 shape (language, then subtags). Whether the locale is supported is the registry's call. */
const LOCALE_TAG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

export class ActivityLocalizationInput extends LocalizedContentInput {
  @ApiProperty({ maxLength: 35, pattern: LOCALE_TAG.source, example: 'ar-PS' })
  @IsString()
  @MaxLength(35)
  @Matches(LOCALE_TAG)
  locale!: string;
}

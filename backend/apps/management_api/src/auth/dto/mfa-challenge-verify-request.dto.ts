import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

export class MfaChallengeVerifyRequest {
  @ApiProperty({ minLength: 1, maxLength: 256, writeOnly: true })
  @IsString()
  @Length(1, 256)
  challengeToken!: string;

  @ApiPropertyOptional({ pattern: '^[0-9]{6}$', writeOnly: true })
  @IsOptional()
  @Matches(/^\d{6}$/)
  code?: string;

  @ApiPropertyOptional({ minLength: 10, maxLength: 32, writeOnly: true })
  @IsOptional()
  @IsString()
  @Length(10, 32)
  recoveryCode?: string;
}

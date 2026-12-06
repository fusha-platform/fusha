import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class CustomerAppleSignInRequest {
  @ApiProperty({ minLength: 1, maxLength: 8192, writeOnly: true })
  @IsString()
  @Length(1, 8192)
  idToken!: string;

  @ApiPropertyOptional({ minLength: 8, maxLength: 256, writeOnly: true })
  @IsOptional()
  @IsString()
  @Length(8, 256)
  nonce?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: 100 })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  displayName?: string;
}

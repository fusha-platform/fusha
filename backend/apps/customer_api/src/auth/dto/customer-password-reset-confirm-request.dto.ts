import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CustomerPasswordResetConfirmRequest {
  @ApiProperty({ minLength: 1, maxLength: 256, writeOnly: true })
  @IsString()
  @Length(1, 256)
  token!: string;

  @ApiProperty({ minLength: 8, maxLength: 128, writeOnly: true })
  @IsString()
  @Length(8, 128)
  newPassword!: string;
}

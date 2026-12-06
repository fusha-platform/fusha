import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CustomerRefreshRequest {
  @ApiProperty({ minLength: 1, maxLength: 256, writeOnly: true })
  @IsString()
  @Length(1, 256)
  refreshToken!: string;
}

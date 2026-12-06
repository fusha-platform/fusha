import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CustomerEmailTokenRequest {
  @ApiProperty({ minLength: 1, maxLength: 256, writeOnly: true })
  @IsString()
  @Length(1, 256)
  token!: string;
}

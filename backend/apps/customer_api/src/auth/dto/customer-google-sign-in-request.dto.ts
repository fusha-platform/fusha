import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CustomerGoogleSignInRequest {
  @ApiProperty({ minLength: 1, maxLength: 8192, writeOnly: true })
  @IsString()
  @Length(1, 8192)
  idToken!: string;
}

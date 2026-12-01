import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export class TotpCodeRequest {
  @ApiProperty({ pattern: '^[0-9]{6}$', writeOnly: true })
  @Matches(/^\d{6}$/)
  code!: string;
}

import { ApiProperty } from '@nestjs/swagger';

export class CustomerAuthSession {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty({ enum: ['Bearer'] })
  tokenType!: 'Bearer';

  @ApiProperty({ description: 'Access-token lifetime in seconds.' })
  expiresIn!: number;

  @ApiProperty()
  refreshToken!: string;
}

import { ApiProperty } from '@nestjs/swagger';

export class CustomerMfaChallenge {
  @ApiProperty()
  challengeToken!: string;

  @ApiProperty()
  expiresIn!: number;
}

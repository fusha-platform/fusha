import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CurrentUser {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiProperty()
  emailVerified!: boolean;

  @ApiPropertyOptional()
  displayName?: string;

  @ApiProperty({ enum: ['Active', 'Suspended', 'Disabled'] })
  accountStatus!: 'Active' | 'Suspended' | 'Disabled';
}

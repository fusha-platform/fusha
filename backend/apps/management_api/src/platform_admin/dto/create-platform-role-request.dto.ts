import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreatePlatformRoleRequest {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetUserId!: string;

  @ApiProperty({ enum: ['grant', 'revoke'] })
  @IsIn(['grant', 'revoke'])
  action!: 'grant' | 'revoke';

  @ApiProperty({ enum: ['Admin', 'SuperAdmin'] })
  @IsIn(['Admin', 'SuperAdmin'])
  role!: 'Admin' | 'SuperAdmin';

  @ApiPropertyOptional({ minLength: 1, maxLength: 500 })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  reason?: string;
}

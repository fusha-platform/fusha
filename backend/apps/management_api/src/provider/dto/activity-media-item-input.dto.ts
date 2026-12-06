import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class ActivityMediaItemInput {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  mediaId!: string;

  @ApiPropertyOptional({ default: false, description: 'At most one item; it must be an image.' })
  @IsOptional()
  @IsBoolean()
  isCover?: boolean;
}

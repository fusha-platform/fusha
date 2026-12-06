import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class StoryItemInput {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  mediaId!: string;

  @ApiProperty({ minimum: 1, maximum: 600000, description: 'How long the item is shown.' })
  @IsInt()
  @Min(1)
  @Max(600_000)
  durationMs!: number;

  @ApiProperty({ enum: ['Draft', 'Published'] })
  @IsIn(['Draft', 'Published'])
  status!: 'Draft' | 'Published';

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startsAt?: Date;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endsAt?: Date;
}

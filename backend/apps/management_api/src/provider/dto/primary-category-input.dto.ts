import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class PrimaryCategoryInput {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;
}

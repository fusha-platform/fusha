import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { StoryContentInput } from '../../shared/dto/story-content-input.dto';

export class PlatformStoryRequest extends StoryContentInput {
  @ApiProperty({ format: 'uuid', description: 'The category the story promotes.' })
  @IsUUID()
  categoryId!: string;
}

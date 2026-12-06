import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { StoryContentInput } from '../../shared/dto/story-content-input.dto';

export class CreateStoryRequest extends StoryContentInput {
  @ApiProperty({ format: 'uuid', description: 'An activity of the organization.' })
  @IsUUID()
  activityId!: string;
}

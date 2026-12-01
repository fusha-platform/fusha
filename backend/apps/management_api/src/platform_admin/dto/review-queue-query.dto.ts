import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQuery } from '../../../../../packages/shared/src/http/pagination';

export class ReviewQueueQuery extends PageQuery {
  @ApiPropertyOptional({
    enum: ['PendingReview', 'ChangesRequested', 'Approved', 'Rejected', 'Withdrawn'],
  })
  @IsOptional()
  @IsIn(['PendingReview', 'ChangesRequested', 'Approved', 'Rejected', 'Withdrawn'])
  status?: 'PendingReview' | 'ChangesRequested' | 'Approved' | 'Rejected' | 'Withdrawn';
}

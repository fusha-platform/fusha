import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQuery } from '../../../../../packages/shared/src/http/pagination';

export class RoleRequestQuery extends PageQuery {
  @ApiPropertyOptional({ enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'] })
  @IsOptional()
  @IsIn(['Pending', 'Approved', 'Rejected', 'Cancelled'])
  status?: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

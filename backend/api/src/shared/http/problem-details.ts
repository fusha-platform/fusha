import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Field-level validation entry inside a problem response. */
export class ProblemFieldError {
  @ApiProperty({ example: 'email' })
  field!: string;

  @ApiProperty({ example: 'invalid_format' })
  code!: string;
}

/** RFC 9457 Problem Details with Fusha's stable `code` (ADR-0005). */
export class ProblemDetails {
  @ApiProperty({ example: 'about:blank' })
  type!: string;

  @ApiProperty({ example: 'Bad Request' })
  title!: string;

  @ApiProperty({ example: 400 })
  status!: number;

  @ApiProperty({ example: 'validation_failed' })
  code!: string;

  @ApiPropertyOptional({
    description: 'Safe, human-readable explanation. Clients localize from `code`.',
  })
  detail?: string;

  @ApiPropertyOptional({ example: '/api/v1/example' })
  instance?: string;

  @ApiProperty({ example: '0f8fad5b-d9cb-469f-a165-70867728950e' })
  requestId!: string;

  @ApiPropertyOptional({ example: false })
  retryable?: boolean;

  @ApiPropertyOptional({ type: [ProblemFieldError] })
  errors?: ProblemFieldError[];
}

export const PROBLEM_CONTENT_TYPE = 'application/problem+json';

import type { ProblemFieldError } from './problem-details';
import type { ErrorCode } from './error-codes';

/** An HTTP-level problem raised by the access layer (validation, authentication, availability). */
export class ProblemException extends Error {
  public constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    public readonly detail?: string,
    public readonly errors?: ProblemFieldError[],
    public readonly retryable = false,
  ) {
    super(detail ?? code);
    this.name = 'ProblemException';
  }
}

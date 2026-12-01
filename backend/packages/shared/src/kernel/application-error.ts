/**
 * Transport-independent application error.
 * `request`: the request was not acceptable (validation).
 * `authentication`: the caller's credentials could not be verified.
 * `authorization`: the caller is known but not allowed (for example, account state).
 * `not_found`: the resource does not exist or is not visible to the caller.
 * `rate_limited`: too many attempts; retry later.
 * `business`: a business rule prevented the transition.
 * `operational`: infrastructure or concurrency failure; retryability is explicit.
 */
export type ApplicationErrorCategory =
  | 'request'
  | 'authentication'
  | 'authorization'
  | 'not_found'
  | 'rate_limited'
  | 'business'
  | 'operational';

export type ApplicationErrorOptions = Readonly<{
  code: string;
  category: ApplicationErrorCategory;
  message: string;
  retryable?: boolean;
  cause?: unknown;
}>;

export class ApplicationError extends Error {
  public readonly code: string;
  public readonly category: ApplicationErrorCategory;
  public readonly retryable: boolean;

  public constructor(options: ApplicationErrorOptions) {
    super(options.message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'ApplicationError';
    this.code = options.code;
    this.category = options.category;
    this.retryable = options.retryable ?? false;
  }
}

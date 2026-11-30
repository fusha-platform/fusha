/**
 * Stable API error codes.
 * Source of truth: contracts/errors/error-codes.yaml (a unit test keeps them in sync).
 */
export const ErrorCodes = {
  validationFailed: 'validation_failed',
  unknownField: 'unknown_field',
  malformedRequest: 'malformed_request',
  unauthenticated: 'unauthenticated',
  forbidden: 'forbidden',
  notFound: 'not_found',
  methodNotAllowed: 'method_not_allowed',
  payloadTooLarge: 'payload_too_large',
  rateLimited: 'rate_limited',
  serviceUnavailable: 'service_unavailable',
  internalError: 'internal_error',
  invalidCredentials: 'invalid_credentials',
  invalidRefreshToken: 'invalid_refresh_token',
  accountSuspended: 'account_suspended',
  accountDisabled: 'account_disabled',
  csrfCheckFailed: 'csrf_check_failed',
  accountExistsWithDifferentMethod: 'account_exists_with_different_method',
  invalidEmailToken: 'invalid_email_token',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

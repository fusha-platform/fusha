/**
 * Stable API error codes implemented by the foundation.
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
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

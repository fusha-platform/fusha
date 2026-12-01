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
  emailNotVerified: 'email_not_verified',
  mfaRequired: 'mfa_required',
  separationOfDuties: 'separation_of_duties',
  lastSuperAdmin: 'last_super_admin',
  invalidStateTransition: 'invalid_state_transition',
  openApplicationExists: 'open_application_exists',
  inviteeNotFound: 'invitee_not_found',
  membershipExists: 'membership_exists',
  branchesNotSupported: 'branches_not_supported',
  invalidCursor: 'invalid_cursor',
  mfaEnrollmentRequired: 'mfa_enrollment_required',
  invalidMfaCode: 'invalid_mfa_code',
  invalidMfaChallenge: 'invalid_mfa_challenge',
  mfaAlreadyEnrolled: 'mfa_already_enrolled',
  mfaNotEnrolled: 'mfa_not_enrolled',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

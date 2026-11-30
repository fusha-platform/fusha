import { ApplicationError } from '../../../shared/src/kernel/application-error';

/** Account states (ADR-0003). Kept separate from platform roles and provider memberships. */
export type AccountStatus = 'Active' | 'Suspended' | 'Disabled';

/** Emails are compared and stored trimmed and lower-cased (the database enforces this too). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * The error for an account that may not sign in or refresh (D-A3), or undefined when it may.
 * Callers check this only after the credentials verified, so the state never reveals an account.
 */
export function accountStateError(status: AccountStatus): ApplicationError | undefined {
  if (status === 'Active') return undefined;
  return status === 'Suspended'
    ? new ApplicationError({
        code: 'account_suspended',
        category: 'authorization',
        message: 'The account is suspended.',
      })
    : new ApplicationError({
        code: 'account_disabled',
        category: 'authorization',
        message: 'The account is disabled.',
      });
}

/** A refresh token is valid until its idle deadline, which never passes the session's absolute deadline. */
export function refreshIdleDeadline(now: Date, idleSeconds: number, absoluteDeadline: Date): Date {
  return new Date(Math.min(now.getTime() + idleSeconds * 1000, absoluteDeadline.getTime()));
}

export type RefreshTokenState = Readonly<{
  sessionSurface: string;
  sessionRevoked: boolean;
  sessionAbsoluteDeadline: Date;
  tokenUsed: boolean;
  tokenIdleDeadline: Date;
}>;

/**
 * What presenting a refresh token means (ADR-0004 item 7). A token presented on the wrong surface
 * is just invalid; an already-used token is reuse, which revokes the whole session.
 */
export function classifyRefresh(
  state: RefreshTokenState,
  surface: string,
  now: Date,
): 'rotate' | 'reuse' | 'invalid' {
  if (state.sessionSurface !== surface || state.sessionRevoked) return 'invalid';
  if (state.tokenUsed) return 'reuse';
  if (state.tokenIdleDeadline <= now || state.sessionAbsoluteDeadline <= now) return 'invalid';
  return 'rotate';
}

export const IdentityErrors = {
  invalidCredentials: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_credentials',
      category: 'authentication',
      message: 'The credentials could not be verified.',
    }),
  invalidRefreshToken: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_refresh_token',
      category: 'authentication',
      message: 'The session cannot be refreshed. Sign in again.',
    }),
  invalidEmailToken: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_email_token',
      category: 'request',
      message: 'The link is invalid, expired or already used.',
    }),
  accountExistsWithDifferentMethod: (): ApplicationError =>
    new ApplicationError({
      code: 'account_exists_with_different_method',
      category: 'business',
      message: 'An account with this email exists. Sign in with its existing method.',
    }),
};

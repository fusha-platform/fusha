export interface GoogleIdentity {
  subject: string;
  email: string;
  emailVerified: boolean;
}

/** Verifies a Google ID token. Returns undefined for any token that is not acceptable. */
export abstract class GoogleIdTokenVerifier {
  public abstract verify(idToken: string): Promise<GoogleIdentity | undefined>;
}

/** Sign in with Apple may omit the email, so only a linked subject can sign in without one. */
export interface AppleIdentity {
  subject: string;
  email?: string;
  emailVerified: boolean;
}

/** Verifies an Apple identity token and, when given, its nonce. Returns undefined for any token that is not acceptable. */
export abstract class AppleIdTokenVerifier {
  public abstract verify(idToken: string, nonce?: string): Promise<AppleIdentity | undefined>;
}

export type EmailLocale = 'en' | 'ar';

/** Outbox event types for authentication email (D-A7). Payload: `{ to, locale, token? }`. */
/** Where the link in an authentication email leads: the Customer app or the Management Dashboard. */
export type EmailSurface = 'customer' | 'management';

export const IdentityEmailEvents = {
  verifyEmail: 'identity.email.verification_requested',
  resetPassword: 'identity.email.password_reset_requested',
  signUpExistingAccount: 'identity.email.sign_up_existing_account',
} as const;

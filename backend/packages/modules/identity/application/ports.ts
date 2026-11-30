export interface GoogleIdentity {
  subject: string;
  email: string;
  emailVerified: boolean;
}

/** Verifies a Google ID token. Returns undefined for any token that is not acceptable. */
export abstract class GoogleIdTokenVerifier {
  public abstract verify(idToken: string): Promise<GoogleIdentity | undefined>;
}

export type EmailLocale = 'en' | 'ar';

/** Outbox event types for authentication email (D-A7). Payload: `{ to, locale, token? }`. */
export const IdentityEmailEvents = {
  verifyEmail: 'identity.email.verification_requested',
  resetPassword: 'identity.email.password_reset_requested',
  signUpExistingAccount: 'identity.email.sign_up_existing_account',
} as const;

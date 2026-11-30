// Public API of the identity module. Other modules and the API surfaces import only from here.
export { IdentityModule } from './identity.module';
export { AuthenticationService } from './application/authentication.service';
export type { CurrentUserView, IssuedSession } from './application/authentication.service';
export { AccountStatusService } from './application/account-status.service';
export { GoogleIdTokenVerifier } from './application/ports';
export type { EmailLocale, GoogleIdentity } from './application/ports';
export { IdentityErrors } from './domain/identity-rules';
export type { AccountStatus } from './domain/identity-rules';

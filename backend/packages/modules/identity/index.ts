// Public API of the identity module. Other modules and the API surfaces import only from here.
export { IdentityModule } from './identity.module';
export { AuthenticationService } from './application/authentication.service';
export type { CurrentUserView, IssuedSession } from './application/authentication.service';
export { AccountStatusService } from './application/account-status.service';
export { IdentityDirectory } from './application/identity-directory';
export type { AccountSummary } from './application/identity-directory';
export { PlatformAuthorizationService } from './application/platform-authorization.service';
export { MfaService } from './application/mfa.service';
export type {
  MfaChallengeIssued,
  MfaStatusView,
  SecondFactor,
  TotpEnrollmentView,
} from './application/mfa.service';
export { PlatformAdministrationService } from './application/platform-administration.service';
export type { AdminUserView, RoleRequestView } from './application/platform-administration.service';
export { AppleIdTokenVerifier, GoogleIdTokenVerifier } from './application/ports';
export type { AppleIdentity, EmailLocale, GoogleIdentity } from './application/ports';
export { IdentityErrors } from './domain/identity-rules';
export type { AccountStatus } from './domain/identity-rules';
export { PLATFORM_PERMISSIONS } from './domain/platform-authorization';
export type { AssignablePlatformRole, PlatformPermission } from './domain/platform-authorization';
export { secondFactorOf } from './application/second-factor';

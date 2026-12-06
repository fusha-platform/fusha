import { Module } from '@nestjs/common';
import { AuditModule } from '../audit';
import { ACCESS_TOKEN_VERIFIER } from '../../shared/src/auth/access-token-verifier';
import { AccountStatusService } from './application/account-status.service';
import { AuthenticationService } from './application/authentication.service';
import { IdentityDirectory } from './application/identity-directory';
import { MfaService } from './application/mfa.service';
import { PlatformAdministrationService } from './application/platform-administration.service';
import { PlatformAuthorizationService } from './application/platform-authorization.service';
import { AppleIdTokenVerifier, GoogleIdTokenVerifier } from './application/ports';
import { AccessTokenService } from './infrastructure/access-token.service';
import { AppleJwksIdTokenVerifier } from './infrastructure/apple-id-token.verifier';
import { AuthEmailHandler } from './infrastructure/auth-email.handler';
import { GoogleJwksIdTokenVerifier } from './infrastructure/google-id-token.verifier';
import { PasswordHasher } from './infrastructure/password-hasher';
import { SecretBox } from './infrastructure/secret-box';
import { RateLimiter } from '../../shared/src/security/rate-limiter';

/**
 * Identity: users, credentials, external identities, sessions, refresh tokens, email
 * verification, password reset and authentication (Phase 1, R-01), plus platform roles, account
 * administration, platform authorization (Phase 2) and TOTP multi-factor authentication (ADR-0008). Provider memberships belong to `providers`.
 *
 * Provides the access-token verifier the global authentication guard uses.
 */
@Module({
  imports: [AuditModule],
  providers: [
    AuthenticationService,
    AccountStatusService,
    AccessTokenService,
    PasswordHasher,
    AuthEmailHandler,
    IdentityDirectory,
    PlatformAuthorizationService,
    PlatformAdministrationService,
    MfaService,
    SecretBox,
    RateLimiter,
    { provide: GoogleIdTokenVerifier, useClass: GoogleJwksIdTokenVerifier },
    { provide: AppleIdTokenVerifier, useClass: AppleJwksIdTokenVerifier },
    { provide: ACCESS_TOKEN_VERIFIER, useExisting: AccessTokenService },
  ],
  exports: [
    AuthenticationService,
    AccountStatusService,
    IdentityDirectory,
    PlatformAuthorizationService,
    PlatformAdministrationService,
    MfaService,
    ACCESS_TOKEN_VERIFIER,
  ],
})
export class IdentityModule {}

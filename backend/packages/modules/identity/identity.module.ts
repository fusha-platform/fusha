import { Module } from '@nestjs/common';
import { ACCESS_TOKEN_VERIFIER } from '../../shared/src/auth/access-token-verifier';
import { AccountStatusService } from './application/account-status.service';
import { AuthenticationService } from './application/authentication.service';
import { GoogleIdTokenVerifier } from './application/ports';
import { AccessTokenService } from './infrastructure/access-token.service';
import { AuthEmailHandler } from './infrastructure/auth-email.handler';
import { GoogleJwksIdTokenVerifier } from './infrastructure/google-id-token.verifier';
import { PasswordHasher } from './infrastructure/password-hasher';

/**
 * Identity (Phase 1 scope, R-01): users, credentials, external identities, sessions, refresh
 * tokens, email verification, password reset and authentication. Platform roles, provider
 * memberships and permissions are Phase 2 and do not belong here yet.
 *
 * Provides the access-token verifier the global authentication guard uses.
 */
@Module({
  providers: [
    AuthenticationService,
    AccountStatusService,
    AccessTokenService,
    PasswordHasher,
    AuthEmailHandler,
    { provide: GoogleIdTokenVerifier, useClass: GoogleJwksIdTokenVerifier },
    { provide: ACCESS_TOKEN_VERIFIER, useExisting: AccessTokenService },
  ],
  exports: [AuthenticationService, AccountStatusService, ACCESS_TOKEN_VERIFIER],
})
export class IdentityModule {}

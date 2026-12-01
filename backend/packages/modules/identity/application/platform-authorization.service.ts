import { Injectable } from '@nestjs/common';
import type { AuthenticatedPrincipal } from '../../../shared/src/auth/access-token-verifier';
import type { AssignablePlatformRole, PlatformPermission } from '../domain/platform-authorization';
import { hasPlatformPermission, PlatformErrors } from '../domain/platform-authorization';
import { IdentityDirectory } from './identity-directory';
import { MfaService } from './mfa.service';

/**
 * Backend-authoritative platform authorization. Roles are re-read from the database on every
 * call; token claims never carry them (D-A4). The access-token check has already ensured that
 * the session is live and the account is Active.
 *
 * MFA is mandatory for Admin and Super Admin (§2.1 item 8, ADR-0008): a privileged account
 * without an authenticator must enroll first, and a session that did not complete MFA is refused.
 */
@Injectable()
export class PlatformAuthorizationService {
  public constructor(
    private readonly directory: IdentityDirectory,
    private readonly mfa: MfaService,
  ) {}

  /** Returns the caller's platform roles, or throws when the permission is not held. */
  public async authorize(
    principal: AuthenticatedPrincipal,
    permission: PlatformPermission,
  ): Promise<AssignablePlatformRole[]> {
    const [account, roles] = await Promise.all([
      this.directory.get(principal.userId),
      this.directory.activeRoles(principal.userId),
    ]);
    if (!account || !hasPlatformPermission(roles, permission)) throw PlatformErrors.forbidden();
    // Privileged access needs a verified email (D-A2) and a multi-factor session.
    if (!account.emailVerified) throw PlatformErrors.emailNotVerified();
    if (!principal.amr.includes('mfa')) {
      throw (await this.mfa.hasActiveFactor(principal.userId))
        ? PlatformErrors.mfaRequired()
        : PlatformErrors.mfaEnrollmentRequired();
    }
    return roles;
  }
}

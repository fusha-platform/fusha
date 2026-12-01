import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuditActor } from '../../audit';
import { AuditService } from '../../audit';
import type { SurfaceAudience } from '../../../shared/src/auth/access-token-verifier';
import type { Environment } from '../../../shared/src/config/environment';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import { ApplicationError } from '../../../shared/src/kernel/application-error';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import { RateLimiter } from '../../../shared/src/security/rate-limiter';
import { generateSecureToken, hashSecureToken } from '../../../shared/src/security/secure-token';
import {
  base32Encode,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  matchTotp,
  otpauthUri,
} from '../domain/totp';
import { SecretBox } from '../infrastructure/secret-box';
import { revokeAllSessions } from './authentication.service';
import { IdentityDirectory } from './identity-directory';

/** A second factor as typed by the user: a 6-digit TOTP code or one recovery code. */
export type SecondFactor = { code: string } | { recoveryCode: string };

export interface MfaChallengeIssued {
  challengeToken: string;
  expiresIn: number;
}

export interface MfaStatusView {
  totpEnrolled: boolean;
  enrolledAt?: Date;
  recoveryCodesRemaining: number;
}

export interface TotpEnrollmentView {
  secret: string;
  otpauthUri: string;
  issuer: string;
  accountName: string;
}

const CHALLENGE_TTL_SECONDS = 300;
const CHALLENGE_MAX_ATTEMPTS = 5;
// Per-account limits for code guessing and enrollment churn (ADR-0008 §5).
const VERIFY_LIMIT = { attempts: 10, windowSeconds: 900 };
const ENROLL_LIMIT = { attempts: 5, windowSeconds: 3600 };

export const MfaErrors = {
  invalidCode: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_mfa_code',
      category: 'request',
      message: 'The code is wrong, expired or already used.',
    }),
  invalidChallenge: (): ApplicationError =>
    new ApplicationError({
      code: 'invalid_mfa_challenge',
      category: 'authentication',
      message: 'The sign-in challenge is no longer valid. Sign in again.',
    }),
  alreadyEnrolled: (): ApplicationError =>
    new ApplicationError({
      code: 'mfa_already_enrolled',
      category: 'business',
      message: 'An authenticator is already enrolled.',
    }),
  notEnrolled: (): ApplicationError =>
    new ApplicationError({
      code: 'mfa_not_enrolled',
      category: 'business',
      message: 'No authenticator is enrolled.',
    }),
};

/**
 * TOTP multi-factor authentication (AUTH-08, ADR-0008). Secrets are sealed with AES-256-GCM and
 * opened only to check a code; recovery codes and challenge tokens are stored as hashes. Every
 * code check is rate limited per account, accepted TOTP steps can never be reused, and each
 * security-relevant change is audited in the same transaction.
 */
@Injectable()
export class MfaService {
  private readonly issuer: string;

  public constructor(
    private readonly prisma: PrismaService,
    private readonly box: SecretBox,
    private readonly limiter: RateLimiter,
    private readonly audit: AuditService,
    private readonly directory: IdentityDirectory,
    config: ConfigService<Environment, true>,
  ) {
    this.issuer = config.get('MFA_ISSUER', { infer: true });
  }

  public async hasActiveFactor(
    userId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<boolean> {
    const factor = await db.mfaTotpFactor.findFirst({
      where: { userId, status: 'Active' },
      select: { userId: true },
    });
    return factor !== null;
  }

  public async status(userId: string): Promise<MfaStatusView> {
    const [factor, remaining] = await Promise.all([
      this.prisma.mfaTotpFactor.findFirst({
        where: { userId, status: 'Active' },
        select: { confirmedAt: true },
      }),
      this.prisma.mfaRecoveryCode.count({ where: { userId, usedAt: null } }),
    ]);
    return {
      totpEnrolled: factor !== null,
      ...(factor?.confirmedAt ? { enrolledAt: factor.confirmedAt } : {}),
      recoveryCodesRemaining: factor ? remaining : 0,
    };
  }

  /**
   * Starts (or restarts) enrollment with a new secret. The secret leaves the server only here,
   * once, so the user can add it to an authenticator; it is never readable again.
   */
  public async startEnrollment(userId: string): Promise<TotpEnrollmentView> {
    await this.limiter.consume(
      `mfa:enroll:${userId}`,
      ENROLL_LIMIT.attempts,
      ENROLL_LIMIT.windowSeconds,
    );
    const account = await this.directory.get(userId);
    if (!account) throw MfaErrors.notEnrolled();
    const secret = generateTotpSecret();
    const sealed = this.box.seal(secret);
    // One statement that replaces only a Pending enrollment. A confirmation holding the row lock
    // makes it wait; PostgreSQL then re-checks the WHERE against the committed (Active) row.
    const written = await this.prisma.$executeRaw`
      INSERT INTO mfa_totp_factors (user_id, secret_ciphertext) VALUES (${userId}::uuid, ${sealed})
      ON CONFLICT (user_id) DO UPDATE SET secret_ciphertext = EXCLUDED.secret_ciphertext,
        status = 'Pending', last_used_step = NULL, created_at = CURRENT_TIMESTAMP
      WHERE mfa_totp_factors.status = 'Pending'`;
    if (written === 0) throw MfaErrors.alreadyEnrolled();
    return {
      secret: base32Encode(secret),
      otpauthUri: otpauthUri(this.issuer, account.email, secret),
      issuer: this.issuer,
      accountName: account.email,
    };
  }

  /**
   * Activates the pending authenticator with a valid code and returns new recovery codes (shown
   * once). The current session counts as multi-factor from now on; `authz_ver` is bumped so the
   * client refreshes and receives an access token that says so.
   */
  public async confirmEnrollment(
    caller: { userId: string; sessionId: string },
    code: string,
  ): Promise<{ recoveryCodes: string[] }> {
    await this.limiter.consume(
      `mfa:verify:${caller.userId}`,
      VERIFY_LIMIT.attempts,
      VERIFY_LIMIT.windowSeconds,
    );
    return this.prisma.$transaction(async (tx) => {
      // Locked until commit, so the code is checked against the enrollment this activates: a
      // concurrent restart or confirmation waits, then finds it Active.
      const [factor] = await tx.$queryRaw<{ secretCiphertext: string; status: string }[]>`
        SELECT secret_ciphertext AS "secretCiphertext", status::text AS status
        FROM mfa_totp_factors WHERE user_id = ${caller.userId}::uuid FOR UPDATE`;
      if (!factor) throw MfaErrors.notEnrolled();
      if (factor.status === 'Active') throw MfaErrors.alreadyEnrolled();
      const step = matchTotp(this.box.open(factor.secretCiphertext), code, Date.now() / 1000);
      if (step === undefined) throw MfaErrors.invalidCode();
      // Version check on the exact secret verified above (defence in depth behind the lock).
      const activated = await tx.mfaTotpFactor.updateMany({
        where: {
          userId: caller.userId,
          status: 'Pending',
          secretCiphertext: factor.secretCiphertext,
        },
        data: { status: 'Active', confirmedAt: new Date(), lastUsedStep: BigInt(step) },
      });
      if (activated.count === 0) throw MfaErrors.alreadyEnrolled();
      const recoveryCodes = await this.replaceRecoveryCodes(tx, caller.userId);
      const session = await tx.session.findFirst({
        where: { id: caller.sessionId, userId: caller.userId, revokedAt: null },
        select: { amr: true },
      });
      if (session) {
        await tx.session.update({
          where: { id: caller.sessionId },
          data: { amr: [...new Set([...session.amr, 'otp', 'mfa'])] },
        });
      }
      await this.directory.bumpAuthorizationVersion(tx, caller.userId);
      await this.audit.record(tx, {
        actor: { type: 'user', userId: caller.userId },
        action: 'mfa.enrolled',
        targetType: 'user',
        targetId: caller.userId,
        newState: { factor: 'totp' },
      });
      return { recoveryCodes };
    });
  }

  /** New recovery codes after proving possession of the authenticator; the old set stops working. */
  public async regenerateRecoveryCodes(
    userId: string,
    code: string,
  ): Promise<{ recoveryCodes: string[] }> {
    await this.limiter.consume(
      `mfa:verify:${userId}`,
      VERIFY_LIMIT.attempts,
      VERIFY_LIMIT.windowSeconds,
    );
    return this.prisma.$transaction(async (tx) => {
      await this.verifyTotp(tx, userId, code);
      const recoveryCodes = await this.replaceRecoveryCodes(tx, userId);
      await this.audit.record(tx, {
        actor: { type: 'user', userId },
        action: 'mfa.recovery_codes_regenerated',
        targetType: 'user',
        targetId: userId,
      });
      return { recoveryCodes };
    });
  }

  /**
   * Removes the account's own authenticator after a valid second factor. Every session is
   * revoked: the user signs in again. Admins then lose platform administration until they
   * enroll again.
   */
  public async disable(userId: string, factor: SecondFactor): Promise<void> {
    await this.limiter.consume(
      `mfa:verify:${userId}`,
      VERIFY_LIMIT.attempts,
      VERIFY_LIMIT.windowSeconds,
    );
    await this.prisma.$transaction(async (tx) => {
      const method = await this.verifySecondFactor(tx, userId, factor);
      await this.removeFactor(tx, userId, 'mfa_disabled');
      await this.audit.record(tx, {
        actor: { type: 'user', userId },
        action: 'mfa.disabled',
        targetType: 'user',
        targetId: userId,
        metadata: { verifiedWith: method },
      });
    });
  }

  /**
   * Administrative reset for an account that lost its authenticator and recovery codes. The
   * caller (PlatformAdministrationService) has already applied the authorization ceiling.
   */
  public async reset(userId: string, actor: AuditActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.mfaTotpFactor.findUnique({
        where: { userId },
        select: { status: true },
      });
      if (!existing) throw MfaErrors.notEnrolled();
      await this.removeFactor(tx, userId, 'mfa_reset');
      await this.audit.record(tx, {
        actor,
        action: 'mfa.reset',
        targetType: 'user',
        targetId: userId,
        previousState: { factor: 'totp', status: existing.status },
      });
    });
  }

  /** A short-lived, single-use challenge for a sign-in that passed the first factor. */
  public async createChallenge(
    userId: string,
    surface: SurfaceAudience,
    amr: string[],
  ): Promise<MfaChallengeIssued> {
    const token = generateSecureToken();
    await this.prisma.mfaChallenge.create({
      data: {
        userId,
        surface,
        amr,
        tokenHash: hashSecureToken(token),
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000),
      },
    });
    return { challengeToken: token, expiresIn: CHALLENGE_TTL_SECONDS };
  }

  /**
   * Verifies the second factor of a challenge. Every attempt counts against the challenge (five
   * at most) and the account's rate limit, even when the code is wrong. Returns the account and
   * the methods the new session records (`otp` or `rec`, plus `mfa`).
   */
  public async completeChallenge(
    challengeToken: string,
    surface: SurfaceAudience,
    factor: SecondFactor,
  ): Promise<{ userId: string; amr: string[] }> {
    const challenge = await this.prisma.mfaChallenge.findUnique({
      where: { tokenHash: hashSecureToken(challengeToken) },
    });
    if (!challenge || challenge.surface !== surface) throw MfaErrors.invalidChallenge();
    const counted = await this.prisma.mfaChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
        expiresAt: { gt: new Date() },
        attempts: { lt: CHALLENGE_MAX_ATTEMPTS },
      },
      data: { attempts: { increment: 1 } },
    });
    if (counted.count === 0) throw MfaErrors.invalidChallenge();
    await this.limiter.consume(
      `mfa:verify:${challenge.userId}`,
      VERIFY_LIMIT.attempts,
      VERIFY_LIMIT.windowSeconds,
    );
    return this.prisma.$transaction(async (tx) => {
      const method = await this.verifySecondFactor(tx, challenge.userId, factor);
      const consumed = await tx.mfaChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      if (consumed.count === 0) throw MfaErrors.invalidChallenge();
      if (method === 'rec') {
        await this.audit.record(tx, {
          actor: { type: 'user', userId: challenge.userId },
          action: 'mfa.recovery_code_used',
          targetType: 'user',
          targetId: challenge.userId,
        });
      }
      return { userId: challenge.userId, amr: [...challenge.amr, method, 'mfa'] };
    });
  }

  /** Checks a TOTP or recovery code; returns the RFC 8176 `amr` value of the method used. */
  private async verifySecondFactor(
    tx: Prisma.TransactionClient,
    userId: string,
    factor: SecondFactor,
  ): Promise<'otp' | 'rec'> {
    if ('code' in factor) {
      await this.verifyTotp(tx, userId, factor.code);
      return 'otp';
    }
    if (!(await this.hasActiveFactor(userId, tx))) throw MfaErrors.invalidCode();
    const used = await tx.mfaRecoveryCode.updateMany({
      where: { userId, codeHash: hashRecoveryCode(factor.recoveryCode), usedAt: null },
      data: { usedAt: new Date() },
    });
    if (used.count === 0) throw MfaErrors.invalidCode();
    return 'rec';
  }

  /** A valid code for a time step later than every step accepted before (no replay). */
  private async verifyTotp(
    tx: Prisma.TransactionClient,
    userId: string,
    code: string,
  ): Promise<void> {
    const factor = await tx.mfaTotpFactor.findFirst({ where: { userId, status: 'Active' } });
    if (!factor) throw MfaErrors.invalidCode();
    const step = matchTotp(this.box.open(factor.secretCiphertext), code, Date.now() / 1000);
    if (step === undefined) throw MfaErrors.invalidCode();
    const accepted = await tx.mfaTotpFactor.updateMany({
      where: {
        userId,
        status: 'Active',
        OR: [{ lastUsedStep: null }, { lastUsedStep: { lt: BigInt(step) } }],
      },
      data: { lastUsedStep: BigInt(step) },
    });
    if (accepted.count === 0) throw MfaErrors.invalidCode();
  }

  private async replaceRecoveryCodes(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<string[]> {
    const codes = generateRecoveryCodes();
    await tx.mfaRecoveryCode.deleteMany({ where: { userId } });
    await tx.mfaRecoveryCode.createMany({
      data: codes.map((code) => ({ userId, codeHash: hashRecoveryCode(code) })),
    });
    return codes;
  }

  private async removeFactor(
    tx: Prisma.TransactionClient,
    userId: string,
    reason: string,
  ): Promise<void> {
    await tx.mfaRecoveryCode.deleteMany({ where: { userId } });
    await tx.mfaTotpFactor.deleteMany({ where: { userId } });
    await tx.mfaChallenge.updateMany({
      where: { userId, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    await revokeAllSessions(tx, userId, reason);
    await this.directory.bumpAuthorizationVersion(tx, userId);
  }
}

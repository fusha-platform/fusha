import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SurfaceAudience } from '../../../shared/src/auth/access-token-verifier';
import type { Environment } from '../../../shared/src/config/environment';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import { OutboxService } from '../../../shared/src/outbox/outbox.service';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import { generateSecureToken, hashSecureToken } from '../../../shared/src/security/secure-token';
import type { AccountStatus } from '../domain/identity-rules';
import {
  accountStateError,
  classifyRefresh,
  IdentityErrors,
  normalizeEmail,
  refreshIdleDeadline,
} from '../domain/identity-rules';
import { AccessTokenService } from '../infrastructure/access-token.service';
import { PasswordHasher } from '../infrastructure/password-hasher';
import type { AppleIdentity, EmailLocale, EmailSurface, GoogleIdentity } from './ports';
import type { MfaChallengeIssued, SecondFactor } from './mfa.service';
import { MfaService } from './mfa.service';
import { AppleIdTokenVerifier, GoogleIdTokenVerifier, IdentityEmailEvents } from './ports';

/** Tokens of a new or refreshed session. The surface decides how the refresh token travels (R-05). */
export interface IssuedSession {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  /** Seconds until the refresh token stops being accepted (idle or absolute, whichever is first). */
  refreshTokenMaxAge: number;
}

export interface CurrentUserView {
  id: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
  accountStatus: AccountStatus;
  /** Always includes the implicit `Customer` role (AUTH-01). */
  platformRoles: ('Customer' | 'Admin' | 'SuperAdmin')[];
}

type SessionUser = { id: string; accountStatus: AccountStatus; authzVersion: number };

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002';

/**
 * Phase 1 authentication use cases (R-01, D-A2..D-A5). Identity only: no platform roles,
 * memberships or permissions. Email side effects are outbox events written in the same
 * transaction as the change (D-A7).
 */
@Injectable()
export class AuthenticationService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Environment, true>,
    private readonly outbox: OutboxService,
    private readonly passwords: PasswordHasher,
    private readonly accessTokens: AccessTokenService,
    private readonly google: GoogleIdTokenVerifier,
    private readonly apple: AppleIdTokenVerifier,
    private readonly mfa: MfaService,
  ) {}

  /** Never reveals whether the email is registered: the caller always gets the same answer. */
  public async signUp(input: {
    email: string;
    password: string;
    displayName?: string;
    locale: EmailLocale;
    emailSurface?: EmailSurface;
  }): Promise<void> {
    const emailSurface = input.emailSurface ?? 'management';
    const email = normalizeEmail(input.email);
    const passwordHash = await this.passwords.hash(input.password);
    try {
      await this.prisma.$transaction(async (tx) => {
        const existing = await tx.user.findUnique({ where: { email }, select: { id: true } });
        if (existing) {
          await this.outbox.enqueue(tx, {
            type: IdentityEmailEvents.signUpExistingAccount,
            payload: {
              to: email,
              locale: input.locale,
              ...(emailSurface === 'customer' ? { surface: emailSurface } : {}),
            },
          });
          return;
        }
        const user = await tx.user.create({
          data: {
            email,
            displayName: input.displayName,
            passwordCredential: { create: { passwordHash } },
          },
          select: { id: true },
        });
        await this.issueEmailToken(tx, user.id, email, 'verify_email', input.locale, emailSurface);
      });
    } catch (error) {
      // A concurrent sign-up with the same email won the race; the answer stays the same.
      if (!isUniqueViolation(error)) throw error;
    }
  }

  public async signInWithPassword(
    input: { email: string; password: string },
    surface: SurfaceAudience,
  ): Promise<IssuedSession | MfaChallengeIssued> {
    const user = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(input.email) },
      select: {
        id: true,
        accountStatus: true,
        authzVersion: true,
        passwordCredential: { select: { passwordHash: true } },
      },
    });
    // Always runs one hash verification, so timing does not reveal whether the account exists.
    const verified = await this.passwords.verify(
      input.password,
      user?.passwordCredential?.passwordHash,
    );
    if (!user || !verified) throw IdentityErrors.invalidCredentials();
    const stateError = accountStateError(user.accountStatus);
    if (stateError) throw stateError;
    return this.completeFirstFactor(user, surface, ['pwd']);
  }

  public async signInWithGoogle(
    idToken: string,
    surface: SurfaceAudience,
  ): Promise<IssuedSession | MfaChallengeIssued> {
    const identity = await this.google.verify(idToken);
    if (!identity) throw IdentityErrors.invalidCredentials();
    const user = await this.findOrCreateFederatedUser('google', identity);
    const stateError = accountStateError(user.accountStatus);
    if (stateError) throw stateError;
    return this.completeFirstFactor(user, surface, ['fed']);
  }

  /**
   * Same rules as Google. `displayName` comes from the client (Apple sends the name only to the app,
   * once) and is used only as the display name of a newly created account; it never identifies anyone.
   */
  public async signInWithApple(
    input: { idToken: string; nonce?: string; displayName?: string },
    surface: SurfaceAudience,
  ): Promise<IssuedSession | MfaChallengeIssued> {
    const identity = await this.apple.verify(input.idToken, input.nonce);
    if (!identity) throw IdentityErrors.invalidCredentials();
    const user = await this.findOrCreateFederatedUser('apple', identity, input.displayName);
    const stateError = accountStateError(user.accountStatus);
    if (stateError) throw stateError;
    return this.completeFirstFactor(user, surface, ['fed']);
  }

  /**
   * Second step of a sign-in for an account with an authenticator (ADR-0008). The session is
   * created only now, with `otp` or `rec` and `mfa` in its `amr`. The account state is checked
   * again, because it may have changed since the first factor.
   */
  public async completeMfaChallenge(
    challengeToken: string,
    surface: SurfaceAudience,
    factor: SecondFactor,
  ): Promise<IssuedSession> {
    const { userId, amr } = await this.mfa.completeChallenge(challengeToken, surface, factor);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, accountStatus: true, authzVersion: true },
    });
    const stateError = accountStateError(user.accountStatus);
    if (stateError) throw stateError;
    return this.startSession(user, surface, amr);
  }

  /**
   * After a verified first factor: accounts with an active authenticator get an MFA challenge and
   * no session; every other account gets its session at once (Customers are never forced into MFA).
   */
  private async completeFirstFactor(
    user: SessionUser,
    surface: SurfaceAudience,
    amr: string[],
  ): Promise<IssuedSession | MfaChallengeIssued> {
    if (await this.mfa.hasActiveFactor(user.id)) {
      return this.mfa.createChallenge(user.id, surface, amr);
    }
    return this.startSession(user, surface, amr);
  }

  /**
   * Rotates a refresh token. A token used before is reuse: the session is revoked. The conditional
   * update makes two concurrent uses of one token resolve to one rotation and one reuse.
   */
  public async refresh(refreshToken: string, surface: SurfaceAudience): Promise<IssuedSession> {
    const now = new Date();
    const outcome = await this.prisma.$transaction(async (tx) => {
      const token = await tx.refreshToken.findUnique({
        where: { tokenHash: hashSecureToken(refreshToken) },
        include: {
          session: {
            include: { user: { select: { id: true, accountStatus: true, authzVersion: true } } },
          },
        },
      });
      if (!token) return { kind: 'invalid' as const };
      const { session } = token;
      let decision = classifyRefresh(
        {
          sessionSurface: session.surface,
          sessionRevoked: session.revokedAt !== null,
          sessionAbsoluteDeadline: session.absoluteExpiresAt,
          tokenUsed: token.usedAt !== null,
          tokenIdleDeadline: token.idleExpiresAt,
        },
        surface,
        now,
      );
      if (decision === 'rotate') {
        const claimed = await tx.refreshToken.updateMany({
          where: { id: token.id, usedAt: null },
          data: { usedAt: now },
        });
        if (claimed.count === 0) decision = 'reuse';
      }
      if (decision === 'reuse') {
        await tx.session.updateMany({
          where: { id: session.id, revokedAt: null },
          data: { revokedAt: now, revokedReason: 'refresh_token_reuse' },
        });
        return { kind: 'invalid' as const };
      }
      if (decision === 'invalid') return { kind: 'invalid' as const };
      if (session.user.accountStatus !== 'Active') {
        return { kind: 'state' as const, status: session.user.accountStatus };
      }
      const next = generateSecureToken();
      const idleExpiresAt = refreshIdleDeadline(
        now,
        this.lifetimes(surface).idle,
        session.absoluteExpiresAt,
      );
      await tx.refreshToken.create({
        data: { sessionId: session.id, tokenHash: hashSecureToken(next), idleExpiresAt },
      });
      return { kind: 'rotated' as const, session, refreshToken: next, idleExpiresAt };
    });

    if (outcome.kind === 'invalid') throw IdentityErrors.invalidRefreshToken();
    if (outcome.kind === 'state') throw accountStateError(outcome.status)!;
    const { session } = outcome;
    return this.tokens(
      {
        userId: session.userId,
        sessionId: session.id,
        audience: surface,
        authzVersion: session.user.authzVersion,
        amr: session.amr,
        authTime: session.authTime,
      },
      outcome.refreshToken,
      outcome.idleExpiresAt,
      now,
    );
  }

  /** Revokes the session owning the refresh token, if any. Idempotent. */
  public async signOut(refreshToken: string | undefined, surface: SurfaceAudience): Promise<void> {
    if (!refreshToken) return;
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashSecureToken(refreshToken) },
      select: { sessionId: true, session: { select: { surface: true } } },
    });
    if (!token || token.session.surface !== surface) return;
    await this.prisma.session.updateMany({
      where: { id: token.sessionId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: 'sign_out' },
    });
  }

  /** Revokes every active session of the account, on every surface. */
  public async signOutEverywhere(userId: string): Promise<void> {
    await revokeAllSessions(this.prisma, userId, 'sign_out_all');
  }

  public async confirmEmailVerification(token: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const userId = await this.consumeEmailToken(tx, token, 'verify_email');
      await tx.user.updateMany({
        where: { id: userId, emailVerifiedAt: null },
        data: { emailVerifiedAt: new Date() },
      });
    });
  }

  public async resendEmailVerification(
    userId: string,
    locale: EmailLocale,
    emailSurface: EmailSurface = 'management',
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { email: true, emailVerifiedAt: true },
      });
      if (!user || user.emailVerifiedAt) return;
      await this.issueEmailToken(tx, userId, user.email, 'verify_email', locale, emailSurface);
    });
  }

  /** Never reveals whether the account exists (D-A2). Only accounts with a password get a link. */
  public async requestPasswordReset(
    email: string,
    locale: EmailLocale,
    emailSurface: EmailSurface = 'management',
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { email: normalizeEmail(email) },
        select: { id: true, email: true, passwordCredential: { select: { userId: true } } },
      });
      if (!user?.passwordCredential) return;
      await this.issueEmailToken(tx, user.id, user.email, 'reset_password', locale, emailSurface);
    });
  }

  /** Sets the new password, consumes the token and revokes every session of the account (D-A2). */
  public async confirmPasswordReset(token: string, newPassword: string): Promise<void> {
    const passwordHash = await this.passwords.hash(newPassword);
    await this.prisma.$transaction(async (tx) => {
      const userId = await this.consumeEmailToken(tx, token, 'reset_password');
      await tx.passwordCredential.update({ where: { userId }, data: { passwordHash } });
      await revokeAllSessions(tx, userId, 'password_reset');
    });
  }

  public async currentUser(userId: string): Promise<CurrentUserView> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        emailVerifiedAt: true,
        displayName: true,
        accountStatus: true,
        platformRoles: {
          where: { status: 'Active' },
          select: { role: true },
          orderBy: { role: 'asc' },
        },
      },
    });
    return {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerifiedAt !== null,
      ...(user.displayName ? { displayName: user.displayName } : {}),
      accountStatus: user.accountStatus,
      platformRoles: ['Customer', ...user.platformRoles.map((assignment) => assignment.role)],
    };
  }

  /**
   * A linked (provider, subject) signs in to its account, whatever email the provider reports now.
   * Otherwise an account is created only for an email the provider verified, and never when that
   * email already belongs to an account: identities are not merged automatically (D-A5). A new
   * account holds no platform role and no membership.
   */
  private async findOrCreateFederatedUser(
    provider: 'google' | 'apple',
    identity: GoogleIdentity | AppleIdentity,
    displayName?: string,
    retried = false,
  ): Promise<SessionUser> {
    const linked = await this.prisma.externalIdentity.findUnique({
      where: { provider_subject: { provider, subject: identity.subject } },
      select: { user: { select: { id: true, accountStatus: true, authzVersion: true } } },
    });
    if (linked) return linked.user;
    // Creating an account needs an email the provider has verified; otherwise anyone could claim an address.
    if (!identity.email || !identity.emailVerified) throw IdentityErrors.invalidCredentials();
    const email = normalizeEmail(identity.email);
    const sameEmail = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (sameEmail) throw IdentityErrors.accountExistsWithDifferentMethod();
    try {
      return await this.prisma.user.create({
        data: {
          email,
          displayName,
          emailVerifiedAt: new Date(),
          externalIdentities: { create: { provider, subject: identity.subject, email } },
        },
        select: { id: true, accountStatus: true, authzVersion: true },
      });
    } catch (error) {
      // A concurrent first sign-in created the account or identity; resolve it once more.
      if (!isUniqueViolation(error) || retried) throw error;
      return this.findOrCreateFederatedUser(provider, identity, displayName, true);
    }
  }

  private async startSession(
    user: SessionUser,
    surface: SurfaceAudience,
    amr: string[],
  ): Promise<IssuedSession> {
    const now = new Date();
    const lifetimes = this.lifetimes(surface);
    const absoluteExpiresAt = new Date(now.getTime() + lifetimes.absolute * 1000);
    const idleExpiresAt = refreshIdleDeadline(now, lifetimes.idle, absoluteExpiresAt);
    const refreshToken = generateSecureToken();
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        surface,
        amr,
        authTime: now,
        absoluteExpiresAt,
        refreshTokens: { create: { tokenHash: hashSecureToken(refreshToken), idleExpiresAt } },
      },
      select: { id: true },
    });
    return this.tokens(
      {
        userId: user.id,
        sessionId: session.id,
        audience: surface,
        authzVersion: user.authzVersion,
        amr,
        authTime: now,
      },
      refreshToken,
      idleExpiresAt,
      now,
    );
  }

  private tokens(
    subject: Parameters<AccessTokenService['issue']>[0],
    refreshToken: string,
    refreshExpiresAt: Date,
    now: Date,
  ): IssuedSession {
    return {
      accessToken: this.accessTokens.issue(subject, now),
      expiresIn: this.accessTokens.ttlSeconds,
      refreshToken,
      refreshTokenMaxAge: Math.max(
        0,
        Math.floor((refreshExpiresAt.getTime() - now.getTime()) / 1000),
      ),
    };
  }

  private lifetimes(surface: SurfaceAudience): { idle: number; absolute: number } {
    return surface === 'management'
      ? {
          idle: this.config.get('AUTH_MANAGEMENT_REFRESH_IDLE_SECONDS', { infer: true }),
          absolute: this.config.get('AUTH_MANAGEMENT_REFRESH_ABSOLUTE_SECONDS', { infer: true }),
        }
      : {
          idle: this.config.get('AUTH_CUSTOMER_REFRESH_IDLE_SECONDS', { infer: true }),
          absolute: this.config.get('AUTH_CUSTOMER_REFRESH_ABSOLUTE_SECONDS', { infer: true }),
        };
  }

  /** Issues a single-use email token and queues its email; earlier unused tokens of that purpose stop working. */
  private async issueEmailToken(
    tx: Prisma.TransactionClient,
    userId: string,
    email: string,
    purpose: 'verify_email' | 'reset_password',
    locale: EmailLocale,
    emailSurface: EmailSurface,
  ): Promise<void> {
    const now = new Date();
    const ttl =
      purpose === 'verify_email'
        ? this.config.get('AUTH_EMAIL_VERIFICATION_TTL_SECONDS', { infer: true })
        : this.config.get('AUTH_PASSWORD_RESET_TTL_SECONDS', { infer: true });
    await tx.emailToken.updateMany({
      where: { userId, purpose, consumedAt: null },
      data: { consumedAt: now },
    });
    const token = generateSecureToken();
    await tx.emailToken.create({
      data: {
        userId,
        purpose,
        tokenHash: hashSecureToken(token),
        expiresAt: new Date(now.getTime() + ttl * 1000),
      },
    });
    await this.outbox.enqueue(tx, {
      type:
        purpose === 'verify_email'
          ? IdentityEmailEvents.verifyEmail
          : IdentityEmailEvents.resetPassword,
      payload: {
        to: email,
        locale,
        token,
        ...(emailSurface === 'customer' ? { surface: emailSurface } : {}),
      },
    });
  }

  /** Atomically marks the token used. A token that is unknown, expired, used or of another purpose fails. */
  private async consumeEmailToken(
    tx: Prisma.TransactionClient,
    token: string,
    purpose: 'verify_email' | 'reset_password',
  ): Promise<string> {
    const now = new Date();
    const tokenHash = hashSecureToken(token);
    const consumed = await tx.emailToken.updateMany({
      where: { tokenHash, purpose, consumedAt: null, expiresAt: { gt: now } },
      data: { consumedAt: now },
    });
    if (consumed.count === 0) throw IdentityErrors.invalidEmailToken();
    const row = await tx.emailToken.findUniqueOrThrow({
      where: { tokenHash },
      select: { userId: true },
    });
    return row.userId;
  }
}

/** Revokes every active session of an account. Shared by password reset, sign-out-all and account state changes. */
export async function revokeAllSessions(
  db: Prisma.TransactionClient,
  userId: string,
  reason: string,
): Promise<void> {
  await db.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date(), revokedReason: reason },
  });
}

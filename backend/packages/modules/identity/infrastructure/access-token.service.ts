import type { KeyObject } from 'node:crypto';
import { createPrivateKey, createPublicKey, generateKeyPairSync } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AccessTokenVerifier,
  AuthenticatedPrincipal,
  SurfaceAudience,
} from '../../../shared/src/auth/access-token-verifier';
import type { Environment } from '../../../shared/src/config/environment';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import { signJws, verifyJws } from './jws';

export interface AccessTokenSubject {
  userId: string;
  sessionId: string;
  audience: SurfaceAudience;
  authzVersion: number;
  amr: string[];
  authTime: Date;
}

const seconds = (date: Date): number => Math.floor(date.getTime() / 1000);

/**
 * Issues and verifies access tokens (D-A4): EdDSA (Ed25519) with a `kid`, audience bound to the
 * surface, claims `sub`, `sid`, `aud`, `authz_ver`, `amr`, `auth_time`. Never roles or permissions.
 *
 * Verification also re-reads the session and the account, so a revoked session, a non-Active
 * account or a changed authorization version (`authz_ver`) stops the token at once, not when it
 * expires.
 */
@Injectable()
export class AccessTokenService implements AccessTokenVerifier {
  private readonly privateKey: KeyObject;
  private readonly publicKey: KeyObject;
  private readonly keyId: string;
  private readonly issuer: string;
  public readonly ttlSeconds: number;

  public constructor(
    config: ConfigService<Environment, true>,
    private readonly prisma: PrismaService,
  ) {
    const pem = config.get('AUTH_JWT_PRIVATE_KEY', { infer: true });
    // Environment validation requires a configured key outside development and test. Without one,
    // a process-local key is generated: access tokens then end with the process (refresh still works).
    this.privateKey = pem
      ? createPrivateKey(pem.replace(/\\n/g, '\n'))
      : generateKeyPairSync('ed25519').privateKey;
    if (this.privateKey.asymmetricKeyType !== 'ed25519') {
      throw new Error('AUTH_JWT_PRIVATE_KEY must be an Ed25519 private key');
    }
    this.publicKey = createPublicKey(this.privateKey);
    this.keyId = config.get('AUTH_JWT_KEY_ID', { infer: true });
    this.issuer = config.get('AUTH_JWT_ISSUER', { infer: true });
    this.ttlSeconds = config.get('AUTH_ACCESS_TOKEN_TTL_SECONDS', { infer: true });
  }

  public issue(subject: AccessTokenSubject, now = new Date()): string {
    return signJws(
      {
        iss: this.issuer,
        sub: subject.userId,
        sid: subject.sessionId,
        aud: subject.audience,
        authz_ver: subject.authzVersion,
        amr: subject.amr,
        auth_time: seconds(subject.authTime),
        iat: seconds(now),
        exp: seconds(now) + this.ttlSeconds,
      },
      this.privateKey,
      'EdDSA',
      this.keyId,
    );
  }

  public async verify(
    token: string,
    audience: SurfaceAudience,
  ): Promise<AuthenticatedPrincipal | undefined> {
    // shortcut: only the current key verifies; add previous public keys by kid when rotation is operated (OPS-05).
    const claims = await verifyJws(token, 'EdDSA', (kid) =>
      kid === this.keyId ? this.publicKey : undefined,
    );
    const now = seconds(new Date());
    if (
      !claims ||
      claims.iss !== this.issuer ||
      claims.aud !== audience ||
      typeof claims.exp !== 'number' ||
      claims.exp <= now ||
      typeof claims.sub !== 'string' ||
      typeof claims.sid !== 'string' ||
      typeof claims.authz_ver !== 'number' ||
      typeof claims.auth_time !== 'number' ||
      !Array.isArray(claims.amr)
    ) {
      return undefined;
    }
    const session = await this.prisma.session.findUnique({
      where: { id: claims.sid },
      select: {
        userId: true,
        surface: true,
        revokedAt: true,
        absoluteExpiresAt: true,
        user: { select: { accountStatus: true, authzVersion: true } },
      },
    });
    if (
      !session ||
      session.userId !== claims.sub ||
      session.surface !== audience ||
      session.revokedAt !== null ||
      session.absoluteExpiresAt <= new Date() ||
      session.user.accountStatus !== 'Active' ||
      // A token issued before an authorization change is stale; the client refreshes (AUTH-07).
      session.user.authzVersion !== claims.authz_ver
    ) {
      return undefined;
    }
    return {
      userId: claims.sub,
      sessionId: claims.sid,
      audience,
      authzVersion: claims.authz_ver,
      amr: claims.amr.filter((value): value is string => typeof value === 'string'),
      authTime: new Date(claims.auth_time * 1000),
    };
  }
}

import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../../shared/src/config/environment';
import { splitList } from '../../../shared/src/config/environment';
import type { AppleIdentity } from '../application/ports';
import { AppleIdTokenVerifier } from '../application/ports';
import type { Fetch } from './jwks-claims-verifier';
import { JwksClaimsVerifier } from './jwks-claims-verifier';

const APPLE_JWKS_URL = 'https://appleid.apple.com/auth/keys';
const APPLE_ISSUER = 'https://appleid.apple.com';

/**
 * Verifies Sign in with Apple identity tokens: RS256 signature against Apple's published keys,
 * issuer, audience (APPLE_CLIENT_IDS: the app bundle id, or the Services id on the web), expiry and,
 * when the client sends one, the nonce. Apple may omit the email and sends `email_verified` as the
 * boolean or the string "true".
 */
@Injectable()
export class AppleJwksIdTokenVerifier extends AppleIdTokenVerifier {
  private claims: JwksClaimsVerifier;

  public constructor(config: ConfigService<Environment, true>) {
    super();
    this.claims = new JwksClaimsVerifier({
      jwksUrl: APPLE_JWKS_URL,
      issuers: [APPLE_ISSUER],
      clientIds: splitList(config.get('APPLE_CLIENT_IDS', { infer: true })),
    });
  }

  /** For tests: a verifier with a fixed key source and audience. */
  public static forTesting(clientIds: string[], fetchJson: Fetch): AppleJwksIdTokenVerifier {
    const verifier = new AppleJwksIdTokenVerifier({
      get: () => '',
    } as unknown as ConfigService<Environment, true>);
    verifier.claims = new JwksClaimsVerifier(
      { jwksUrl: APPLE_JWKS_URL, issuers: [APPLE_ISSUER], clientIds },
      fetchJson,
    );
    return verifier;
  }

  public async verify(idToken: string, nonce?: string): Promise<AppleIdentity | undefined> {
    const claims = await this.claims.verifiedClaims(idToken);
    if (!claims) return undefined;
    if (nonce !== undefined) {
      // The client sends the raw nonce; Apple embeds either it or its SHA-256 hex digest.
      const embedded = claims.nonce;
      const hashed = createHash('sha256').update(nonce).digest('hex');
      if (typeof embedded !== 'string' || (embedded !== nonce && embedded !== hashed)) {
        return undefined;
      }
    }
    return {
      subject: String(claims.sub),
      ...(typeof claims.email === 'string' && claims.email.length > 0
        ? { email: claims.email }
        : {}),
      emailVerified: claims.email_verified === true || claims.email_verified === 'true',
    };
  }
}

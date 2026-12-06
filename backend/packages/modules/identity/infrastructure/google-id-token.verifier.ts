import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../../shared/src/config/environment';
import { splitList } from '../../../shared/src/config/environment';
import type { GoogleIdentity } from '../application/ports';
import { GoogleIdTokenVerifier } from '../application/ports';
import type { Fetch } from './jwks-claims-verifier';
import { JwksClaimsVerifier } from './jwks-claims-verifier';

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

/** Verifies Google ID tokens: signature, issuer, audience (GOOGLE_CLIENT_IDS) and expiry. */
@Injectable()
export class GoogleJwksIdTokenVerifier extends GoogleIdTokenVerifier {
  private claims: JwksClaimsVerifier;

  public constructor(config: ConfigService<Environment, true>) {
    super();
    this.claims = new JwksClaimsVerifier({
      jwksUrl: GOOGLE_JWKS_URL,
      issuers: GOOGLE_ISSUERS,
      clientIds: splitList(config.get('GOOGLE_CLIENT_IDS', { infer: true })),
    });
  }

  /** For tests: a verifier with a fixed key source and audience. */
  public static forTesting(clientIds: string[], fetchJson: Fetch): GoogleJwksIdTokenVerifier {
    const verifier = new GoogleJwksIdTokenVerifier({
      get: () => '',
    } as unknown as ConfigService<Environment, true>);
    verifier.claims = new JwksClaimsVerifier(
      { jwksUrl: GOOGLE_JWKS_URL, issuers: GOOGLE_ISSUERS, clientIds },
      fetchJson,
    );
    return verifier;
  }

  public async verify(idToken: string): Promise<GoogleIdentity | undefined> {
    const claims = await this.claims.verifiedClaims(idToken);
    if (!claims || typeof claims.email !== 'string') return undefined;
    return {
      subject: String(claims.sub),
      email: claims.email,
      emailVerified: claims.email_verified === true || claims.email_verified === 'true',
    };
  }
}

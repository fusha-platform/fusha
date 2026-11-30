import type { JsonWebKey, KeyObject } from 'node:crypto';
import { createPublicKey } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../../shared/src/config/environment';
import { splitList } from '../../../shared/src/config/environment';
import type { GoogleIdentity } from '../application/ports';
import { GoogleIdTokenVerifier } from '../application/ports';
import { verifyJws } from './jws';

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];
const CLOCK_SKEW_SECONDS = 60;

type Fetch = (url: string) => Promise<Pick<Response, 'ok' | 'json' | 'headers'>>;

/**
 * Verifies Google ID tokens against Google's published keys: RS256 signature, issuer, audience
 * (GOOGLE_CLIENT_IDS) and expiry. Keys are cached for the max-age Google sends. With no client
 * ids configured, every token is rejected.
 */
@Injectable()
export class GoogleJwksIdTokenVerifier extends GoogleIdTokenVerifier {
  private readonly logger = new Logger(GoogleJwksIdTokenVerifier.name);
  private readonly clientIds: string[];
  private keys: { byId: Map<string, KeyObject>; expiresAt: number } | undefined;
  private readonly fetchJson: Fetch;

  public constructor(config: ConfigService<Environment, true>) {
    super();
    this.clientIds = splitList(config.get('GOOGLE_CLIENT_IDS', { infer: true }));
    this.fetchJson = (url) => fetch(url);
  }

  /** For tests: a verifier with a fixed key source and audience. */
  public static forTesting(clientIds: string[], fetchJson: Fetch): GoogleJwksIdTokenVerifier {
    const verifier = new GoogleJwksIdTokenVerifier({
      get: () => clientIds.join(','),
    } as unknown as ConfigService<Environment, true>);
    (verifier as unknown as { fetchJson: Fetch }).fetchJson = fetchJson;
    return verifier;
  }

  public async verify(idToken: string): Promise<GoogleIdentity | undefined> {
    if (this.clientIds.length === 0) return undefined;
    const claims = await verifyJws(idToken, 'RS256', (kid) => this.key(kid));
    const now = Math.floor(Date.now() / 1000);
    if (
      !claims ||
      !GOOGLE_ISSUERS.includes(String(claims.iss)) ||
      !this.clientIds.includes(String(claims.aud)) ||
      typeof claims.exp !== 'number' ||
      claims.exp + CLOCK_SKEW_SECONDS <= now ||
      typeof claims.sub !== 'string' ||
      claims.sub.length === 0 ||
      typeof claims.email !== 'string'
    ) {
      return undefined;
    }
    return {
      subject: claims.sub,
      email: claims.email,
      emailVerified: claims.email_verified === true || claims.email_verified === 'true',
    };
  }

  private async key(kid: string): Promise<KeyObject | undefined> {
    if (!this.keys || this.keys.expiresAt <= Date.now() || !this.keys.byId.has(kid)) {
      await this.refreshKeys();
    }
    return this.keys?.byId.get(kid);
  }

  private async refreshKeys(): Promise<void> {
    try {
      const response = await this.fetchJson(GOOGLE_JWKS_URL);
      if (!response.ok) throw new Error('Google keys request failed');
      const body = (await response.json()) as { keys?: (JsonWebKey & { kid?: string })[] };
      const byId = new Map<string, KeyObject>();
      for (const jwk of body.keys ?? []) {
        if (jwk.kid && jwk.kty === 'RSA')
          byId.set(jwk.kid, createPublicKey({ key: jwk, format: 'jwk' }));
      }
      const maxAge = Number(
        /max-age=(\d+)/.exec(response.headers.get('cache-control') ?? '')?.[1] ?? 300,
      );
      this.keys = { byId, expiresAt: Date.now() + maxAge * 1000 };
    } catch (error) {
      // An unknown kid or an outage must not turn into a sign-in; the token is just rejected.
      this.logger.warn(
        `Google keys unavailable: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}

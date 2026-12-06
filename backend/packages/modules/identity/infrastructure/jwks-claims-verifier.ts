import type { JsonWebKey, KeyObject } from 'node:crypto';
import { createPublicKey } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { verifyJws } from './jws';

const CLOCK_SKEW_SECONDS = 60;

export type Fetch = (url: string) => Promise<Pick<Response, 'ok' | 'json' | 'headers'>>;

export interface JwksSource {
  jwksUrl: string;
  issuers: string[];
  clientIds: string[];
}

/**
 * Shared part of the federated ID token verifiers: RS256 signature against the provider's
 * published keys (cached for the max-age the provider sends), issuer, audience and expiry.
 * With no client ids configured, every token is rejected.
 */
export class JwksClaimsVerifier {
  private readonly logger = new Logger(JwksClaimsVerifier.name);
  private keys: { byId: Map<string, KeyObject>; expiresAt: number } | undefined;

  public constructor(
    private readonly source: JwksSource,
    private readonly fetchJson: Fetch = (url) => fetch(url),
  ) {}

  public async verifiedClaims(idToken: string): Promise<Record<string, unknown> | undefined> {
    if (this.source.clientIds.length === 0) return undefined;
    const claims = await verifyJws(idToken, 'RS256', (kid) => this.key(kid));
    const now = Math.floor(Date.now() / 1000);
    if (
      !claims ||
      !this.source.issuers.includes(String(claims.iss)) ||
      !this.source.clientIds.includes(String(claims.aud)) ||
      typeof claims.exp !== 'number' ||
      claims.exp + CLOCK_SKEW_SECONDS <= now ||
      typeof claims.sub !== 'string' ||
      claims.sub.length === 0
    ) {
      return undefined;
    }
    return claims;
  }

  private async key(kid: string): Promise<KeyObject | undefined> {
    if (!this.keys || this.keys.expiresAt <= Date.now() || !this.keys.byId.has(kid)) {
      await this.refreshKeys();
    }
    return this.keys?.byId.get(kid);
  }

  private async refreshKeys(): Promise<void> {
    try {
      const response = await this.fetchJson(this.source.jwksUrl);
      if (!response.ok) throw new Error('key request failed');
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
        `Identity provider keys unavailable (${this.source.jwksUrl}): ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}

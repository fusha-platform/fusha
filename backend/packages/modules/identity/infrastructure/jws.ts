import type { KeyObject } from 'node:crypto';
import { sign, verify } from 'node:crypto';

/**
 * Compact JWS (JWT) signing and verification with the Node standard library. The algorithm is fixed
 * by the caller and the token's `alg` header must equal it, so `none` and algorithm-confusion
 * tokens are rejected.
 */
export type JwsAlgorithm = 'EdDSA' | 'RS256';

const encode = (value: unknown): string =>
  Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');

function parse(segment: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

const digestOf = (algorithm: JwsAlgorithm): string | null =>
  algorithm === 'EdDSA' ? null : 'sha256';

export function signJws(
  payload: Record<string, unknown>,
  key: KeyObject,
  algorithm: JwsAlgorithm,
  keyId: string,
): string {
  const input = `${encode({ alg: algorithm, typ: 'JWT', kid: keyId })}.${encode(payload)}`;
  return `${input}.${sign(digestOf(algorithm), Buffer.from(input), key).toString('base64url')}`;
}

/** The payload of a correctly signed token, or undefined. Claims are not checked here. */
export async function verifyJws(
  token: string,
  algorithm: JwsAlgorithm,
  keyFor: (keyId: string) => KeyObject | undefined | Promise<KeyObject | undefined>,
): Promise<Record<string, unknown> | undefined> {
  const parts = token.split('.');
  if (parts.length !== 3) return undefined;
  const [headerPart = '', payloadPart = '', signaturePart = ''] = parts;
  const header = parse(headerPart);
  if (header?.alg !== algorithm || typeof header.kid !== 'string') return undefined;
  const key = await keyFor(header.kid);
  if (!key) return undefined;
  const valid = verify(
    digestOf(algorithm),
    Buffer.from(`${headerPart}.${payloadPart}`),
    key,
    Buffer.from(signaturePart, 'base64url'),
  );
  return valid ? parse(payloadPart) : undefined;
}

import { createHash, randomBytes } from 'node:crypto';

/** A new opaque secret token (256 bits, base64url). */
export function generateSecureToken(): string {
  return randomBytes(32).toString('base64url');
}

/** SHA-256 hex digest used to store and look up secret tokens. The token itself is never stored. */
export function hashSecureToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

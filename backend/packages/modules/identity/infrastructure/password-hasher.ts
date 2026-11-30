import type { ScryptOptions } from 'node:crypto';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';

const PARAMS = { N: 2 ** 15, r: 8, p: 1 } as const;
const KEY_LENGTH = 32;
const MAX_MEMORY = 128 * PARAMS.N * PARAMS.r * 2;

function derive(password: string, salt: Buffer, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}

/**
 * Password hashing with scrypt from the Node standard library (memory-hard, per-password salt).
 * Stored format: `scrypt$N$r$p$salt$hash` (base64url), so parameters can be raised later and old
 * hashes still verify.
 */
@Injectable()
export class PasswordHasher {
  /** A valid hash of a random password, verified against when no account exists, to even out timing. */
  private readonly decoy: Promise<string> = this.hash(randomBytes(16).toString('hex'));

  public async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await derive(password, salt, { ...PARAMS, maxmem: MAX_MEMORY });
    return [
      'scrypt',
      PARAMS.N,
      PARAMS.r,
      PARAMS.p,
      salt.toString('base64url'),
      key.toString('base64url'),
    ].join('$');
  }

  public async verify(password: string, stored: string | undefined): Promise<boolean> {
    const [scheme, n, r, p, salt, expected] = (stored ?? (await this.decoy)).split('$');
    if (scheme !== 'scrypt' || !salt || !expected) return false;
    const options = { N: Number(n), r: Number(r), p: Number(p) };
    if (![options.N, options.r, options.p].every((value) => Number.isInteger(value) && value > 0)) {
      return false;
    }
    const want = Buffer.from(expected, 'base64url');
    const key = await derive(password, Buffer.from(salt, 'base64url'), {
      ...options,
      maxmem: 128 * options.N * options.r * 2,
    });
    return stored !== undefined && key.length === want.length && timingSafeEqual(key, want);
  }
}

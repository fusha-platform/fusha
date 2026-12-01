import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../../shared/src/config/environment';

const VERSION = 'v1';

/**
 * Encrypts small secrets (TOTP seeds) at rest with AES-256-GCM. The format carries a version so
 * the key can be rotated later: `v1:<iv>:<tag>:<ciphertext>`, base64url parts. A tampered value
 * or a wrong key fails authentication instead of decrypting to garbage.
 */
@Injectable()
export class SecretBox {
  private readonly key: Buffer;

  public constructor(config: ConfigService<Environment, true>) {
    const configured = config.get('MFA_ENCRYPTION_KEY', { infer: true });
    // Environment validation requires a 32-byte key outside development and test.
    // shortcut: one key, no rotation yet; add keyed versions (v2, ...) when the key is rotated (OPS-05).
    this.key = configured ? Buffer.from(configured, 'base64') : randomBytes(32);
  }

  public seal(plaintext: Buffer): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    return [VERSION, iv, cipher.getAuthTag(), ciphertext]
      .map((part) => (typeof part === 'string' ? part : part.toString('base64url')))
      .join(':');
  }

  public open(sealed: string): Buffer {
    const [version, iv, tag, ciphertext] = sealed.split(':');
    if (version !== VERSION || !iv || !tag || ciphertext === undefined) {
      throw new Error('unsupported sealed secret');
    }
    const decipher = createDecipheriv('aes-256-gcm', this.key, Buffer.from(iv, 'base64url'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]);
  }
}

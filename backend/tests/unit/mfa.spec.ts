import type { ConfigService } from '@nestjs/config';
import {
  base32Decode,
  base32Encode,
  generateRecoveryCodes,
  hashRecoveryCode,
  matchTotp,
  otpauthUri,
  timeStep,
  totpCode,
} from '../../packages/modules/identity/domain/totp';
import { SecretBox } from '../../packages/modules/identity/infrastructure/secret-box';
import type { Environment } from '../../packages/shared/src/config/environment';

// RFC 6238 Appendix B (SHA-1 seed "12345678901234567890").
const RFC_SECRET = Buffer.from('12345678901234567890', 'ascii');

describe('TOTP (RFC 6238)', () => {
  it.each([
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
    [20000000000, '65353130'],
  ])('matches the RFC test vector at T=%i', (time, expected) => {
    expect(totpCode(RFC_SECRET, timeStep(time), 8)).toBe(expected);
    expect(totpCode(RFC_SECRET, timeStep(time))).toBe(expected.slice(-6));
  });

  it('accepts one step of drift either way and reports the matched step', () => {
    const now = 1_700_000_000;
    const step = timeStep(now);
    for (const offset of [-1, 0, 1]) {
      expect(matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step + offset), now)).toBe(step + offset);
    }
    for (const offset of [-2, 2]) {
      expect(matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step + offset), now)).toBeUndefined();
    }
  });

  it('rejects malformed codes', () => {
    for (const code of ['', '12345', '1234567', 'abcdef', '12 456']) {
      expect(matchTotp(RFC_SECRET, code, 1_700_000_000)).toBeUndefined();
    }
  });

  it('encodes base32 per RFC 4648 and builds an authenticator URI', () => {
    expect(base32Encode(Buffer.from('foobar'))).toBe('MZXW6YTBOI');
    expect(base32Decode('mzxw6ytboi').toString()).toBe('foobar');
    const uri = new URL(otpauthUri('Fusha', 'rania@example.com', RFC_SECRET));
    expect(uri.protocol).toBe('otpauth:');
    expect(uri.host).toBe('totp');
    expect(decodeURIComponent(uri.pathname)).toBe('/Fusha:rania@example.com');
    expect(Object.fromEntries(uri.searchParams)).toEqual({
      secret: base32Encode(RFC_SECRET),
      issuer: 'Fusha',
      algorithm: 'SHA1',
      digits: '6',
      period: '30',
    });
  });
});

describe('recovery codes', () => {
  it('generates ten distinct codes in the documented format', () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    for (const code of codes) expect(code).toMatch(/^[a-z2-7]{5}-[a-z2-7]{5}$/);
  });

  it('hashes so that case, spaces and dashes do not matter', () => {
    expect(hashRecoveryCode('ABCDE-FGHIJ')).toBe(hashRecoveryCode(' abcdefghij '));
    expect(hashRecoveryCode('abcde-fghij')).not.toBe(hashRecoveryCode('abcde-fghik'));
    expect(hashRecoveryCode('abcde-fghij')).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('SecretBox', () => {
  const box = (key: Buffer): SecretBox =>
    new SecretBox({ get: () => key.toString('base64') } as unknown as ConfigService<
      Environment,
      true
    >);
  const secret = Buffer.from('a totp seed of twenty');

  it('round-trips and never stores the plaintext', () => {
    const sealed = box(Buffer.alloc(32, 1)).seal(secret);
    expect(sealed).toMatch(/^v1:[\w-]+:[\w-]+:[\w-]+$/);
    expect(sealed).not.toContain(secret.toString('base64url'));
    expect(box(Buffer.alloc(32, 1)).open(sealed)).toEqual(secret);
    expect(box(Buffer.alloc(32, 1)).seal(secret)).not.toBe(sealed); // random IV
  });

  it('rejects a tampered value and a wrong key', () => {
    const sealed = box(Buffer.alloc(32, 1)).seal(secret);
    const parts = sealed.split(':');
    const ciphertext = Buffer.from(parts[3]!, 'base64url');
    ciphertext[0] = ciphertext[0]! ^ 1;
    const tampered = [parts[0], parts[1], parts[2], ciphertext.toString('base64url')].join(':');
    expect(() => box(Buffer.alloc(32, 1)).open(tampered)).toThrow();
    expect(() => box(Buffer.alloc(32, 2)).open(sealed)).toThrow();
    expect(() => box(Buffer.alloc(32, 1)).open('v0:x:y:z')).toThrow(/unsupported/);
  });
});

import { createHash, generateKeyPairSync } from 'node:crypto';
import { AppleJwksIdTokenVerifier } from '../../packages/modules/identity/infrastructure/apple-id-token.verifier';
import { signJws } from '../../packages/modules/identity/infrastructure/jws';

describe('AppleJwksIdTokenVerifier', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwks = { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'a1', alg: 'RS256' }] };
  const fetchJson = jest.fn(async () => ({
    ok: true,
    json: async () => jwks,
    headers: new Headers({ 'cache-control': 'public, max-age=3600' }),
  }));
  const verifier = AppleJwksIdTokenVerifier.forTesting(['com.fusha.customer'], fetchJson);
  const exp = Math.floor(Date.now() / 1000) + 600;
  const valid = {
    iss: 'https://appleid.apple.com',
    aud: 'com.fusha.customer',
    sub: '001234.abcdef.5678',
    email: 'abc@privaterelay.appleid.com',
    email_verified: 'true',
    exp,
  };
  const sign = (claims: Record<string, unknown>): string =>
    signJws(claims, privateKey, 'RS256', 'a1');

  it('accepts a signed token, reads the string email_verified, and fetches Apple keys once', async () => {
    await expect(verifier.verify(sign(valid))).resolves.toEqual({
      subject: '001234.abcdef.5678',
      email: 'abc@privaterelay.appleid.com',
      emailVerified: true,
    });
    await verifier.verify(sign(valid));
    expect(fetchJson).toHaveBeenCalledTimes(1);
  });

  it('returns no email when the token has none and treats a missing verified flag as unverified', async () => {
    const bare: Record<string, unknown> = { ...valid };
    delete bare.email;
    delete bare.email_verified;
    await expect(verifier.verify(sign(bare))).resolves.toEqual({
      subject: '001234.abcdef.5678',
      emailVerified: false,
    });
  });

  it.each([
    ['another audience', { aud: 'com.evil.app' }],
    ['another issuer', { iss: 'https://accounts.google.com' }],
    ['an expired token', { exp: exp - 3600 }],
    ['a token without a subject', { sub: '' }],
  ])('rejects %s', async (_name, change) => {
    await expect(verifier.verify(sign({ ...valid, ...change }))).resolves.toBeUndefined();
  });

  it('rejects a token signed by another key, a malformed token and any token with no client id', async () => {
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    await expect(verifier.verify(signJws(valid, other, 'RS256', 'a1'))).resolves.toBeUndefined();
    await expect(verifier.verify('not.a.jwt')).resolves.toBeUndefined();
    const unconfigured = AppleJwksIdTokenVerifier.forTesting([], fetchJson);
    await expect(unconfigured.verify(sign(valid))).resolves.toBeUndefined();
  });

  it('checks the nonce when given: raw or SHA-256 hex matches, anything else does not', async () => {
    const raw = 'nonce-1234567890';
    const hashed = createHash('sha256').update(raw).digest('hex');
    await expect(verifier.verify(sign({ ...valid, nonce: raw }), raw)).resolves.toBeDefined();
    await expect(verifier.verify(sign({ ...valid, nonce: hashed }), raw)).resolves.toBeDefined();
    await expect(
      verifier.verify(sign({ ...valid, nonce: hashed }), 'another-nonce-1'),
    ).resolves.toBeUndefined();
    await expect(verifier.verify(sign(valid), raw)).resolves.toBeUndefined();
    await expect(verifier.verify(sign({ ...valid, nonce: raw }))).resolves.toBeDefined();
  });

  it('rejects every token while Apple keys are unavailable', async () => {
    const down = AppleJwksIdTokenVerifier.forTesting(['com.fusha.customer'], async () => ({
      ok: false,
      json: async () => ({}),
      headers: new Headers(),
    }));
    await expect(down.verify(sign(valid))).resolves.toBeUndefined();
  });
});

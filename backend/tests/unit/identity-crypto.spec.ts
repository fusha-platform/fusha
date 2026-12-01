import { generateKeyPairSync } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import { AccessTokenService } from '../../packages/modules/identity/infrastructure/access-token.service';
import { GoogleJwksIdTokenVerifier } from '../../packages/modules/identity/infrastructure/google-id-token.verifier';
import { signJws, verifyJws } from '../../packages/modules/identity/infrastructure/jws';
import { PasswordHasher } from '../../packages/modules/identity/infrastructure/password-hasher';
import type { Environment } from '../../packages/shared/src/config/environment';
import { validateEnvironment } from '../../packages/shared/src/config/environment';
import type { PrismaService } from '../../packages/shared/src/persistence/prisma.service';

const config = (overrides: Record<string, string> = {}): ConfigService<Environment, true> => {
  const environment = validateEnvironment({ ...process.env, ...overrides });
  return { get: (key: keyof Environment) => environment[key] } as unknown as ConfigService<
    Environment,
    true
  >;
};

const b64 = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64url');

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('correct horse battery staple');
    expect(hash).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(hash).not.toContain('correct horse');
    await expect(hasher.verify('correct horse battery staple', hash)).resolves.toBe(true);
    await expect(hasher.verify('wrong password', hash)).resolves.toBe(false);
  });

  it('salts every hash and rejects missing or malformed hashes', async () => {
    expect(await hasher.hash('same')).not.toBe(await hasher.hash('same'));
    await expect(hasher.verify('anything', undefined)).resolves.toBe(false);
    await expect(hasher.verify('anything', 'plain$text')).resolves.toBe(false);
  });
});

describe('JWS', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');

  it('round-trips a signed payload', async () => {
    const token = signJws({ sub: 'u' }, privateKey, 'EdDSA', 'k1');
    await expect(verifyJws(token, 'EdDSA', () => publicKey)).resolves.toEqual({ sub: 'u' });
  });

  it('rejects alg none, another alg, a tampered payload and an unknown key', async () => {
    const token = signJws({ sub: 'u' }, privateKey, 'EdDSA', 'k1');
    const [header, , signature] = token.split('.');
    const none = `${b64({ alg: 'none', kid: 'k1' })}.${b64({ sub: 'admin' })}.`;
    await expect(verifyJws(none, 'EdDSA', () => publicKey)).resolves.toBeUndefined();
    await expect(verifyJws(token, 'RS256', () => publicKey)).resolves.toBeUndefined();
    await expect(
      verifyJws(`${header}.${b64({ sub: 'admin' })}.${signature}`, 'EdDSA', () => publicKey),
    ).resolves.toBeUndefined();
    await expect(verifyJws(token, 'EdDSA', () => undefined)).resolves.toBeUndefined();
  });
});

describe('AccessTokenService', () => {
  const session = {
    userId: '11111111-1111-4111-8111-111111111111',
    surface: 'management',
    revokedAt: null as Date | null,
    absoluteExpiresAt: new Date(Date.now() + 3600_000),
    user: { accountStatus: 'Active', authzVersion: 3 },
  };
  const findUnique = jest.fn();
  const prisma = { session: { findUnique } } as unknown as PrismaService;
  const service = new AccessTokenService(config(), prisma);
  const subject = {
    userId: session.userId,
    sessionId: '22222222-2222-4222-8222-222222222222',
    audience: 'management' as const,
    authzVersion: 3,
    amr: ['pwd'],
    authTime: new Date('2026-11-30T10:00:00Z'),
  };

  beforeEach(() => findUnique.mockReset().mockResolvedValue(session));

  it('issues the D-A4 claims and no roles or permissions', () => {
    const [header, payload] = service.issue(subject).split('.');
    expect(JSON.parse(Buffer.from(header!, 'base64url').toString())).toEqual({
      alg: 'EdDSA',
      typ: 'JWT',
      kid: 'fusha-1',
    });
    const claims = JSON.parse(Buffer.from(payload!, 'base64url').toString()) as Record<
      string,
      unknown
    >;
    expect(Object.keys(claims).sort()).toEqual(
      ['amr', 'aud', 'auth_time', 'authz_ver', 'exp', 'iat', 'iss', 'sid', 'sub'].sort(),
    );
    expect(claims).toMatchObject({ aud: 'management', sid: subject.sessionId, authz_ver: 3 });
    expect((claims.exp as number) - (claims.iat as number)).toBe(600);
  });

  it('accepts a token on its own surface with an active session', async () => {
    await expect(service.verify(service.issue(subject), 'management')).resolves.toMatchObject({
      userId: subject.userId,
      sessionId: subject.sessionId,
      amr: ['pwd'],
    });
  });

  it('rejects a token on the other surface without touching the database', async () => {
    await expect(service.verify(service.issue(subject), 'customer')).resolves.toBeUndefined();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects expired tokens and tokens from another key', async () => {
    const expired = service.issue(subject, new Date(Date.now() - 601_000));
    await expect(service.verify(expired, 'management')).resolves.toBeUndefined();
    const other = new AccessTokenService(config(), prisma);
    await expect(other.verify(service.issue(subject), 'management')).resolves.toBeUndefined();
  });

  it.each([
    ['a revoked session', { revokedAt: new Date() }],
    ['a session of another surface', { surface: 'customer' }],
    ['a suspended account', { user: { accountStatus: 'Suspended', authzVersion: 3 } }],
    ['a disabled account', { user: { accountStatus: 'Disabled', authzVersion: 3 } }],
    ['a stale authorization version', { user: { accountStatus: 'Active', authzVersion: 4 } }],
    ['an expired session', { absoluteExpiresAt: new Date(Date.now() - 1000) }],
  ])('rejects %s', async (_name, change) => {
    findUnique.mockResolvedValue({ ...session, ...change });
    await expect(service.verify(service.issue(subject), 'management')).resolves.toBeUndefined();
  });

  it('refuses a configured key that is not Ed25519', () => {
    const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({
      type: 'pkcs8',
      format: 'pem',
    }) as string;
    expect(() => new AccessTokenService(config({ AUTH_JWT_PRIVATE_KEY: rsa }), prisma)).toThrow(
      /Ed25519/,
    );
  });
});

describe('GoogleJwksIdTokenVerifier', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwks = { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'g1', alg: 'RS256' }] };
  const fetchJson = jest.fn(async () => ({
    ok: true,
    json: async () => jwks,
    headers: new Headers({ 'cache-control': 'public, max-age=3600' }),
  }));
  const verifier = GoogleJwksIdTokenVerifier.forTesting(['client-1'], fetchJson);
  const exp = Math.floor(Date.now() / 1000) + 600;
  const valid = {
    iss: 'https://accounts.google.com',
    aud: 'client-1',
    sub: 'google-sub-1',
    email: 'Rania@Example.com',
    email_verified: true,
    exp,
  };

  it('accepts a correctly signed token for a configured client and caches the keys', async () => {
    const token = signJws(valid, privateKey, 'RS256', 'g1');
    await expect(verifier.verify(token)).resolves.toEqual({
      subject: 'google-sub-1',
      email: 'Rania@Example.com',
      emailVerified: true,
    });
    await verifier.verify(token);
    expect(fetchJson).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['another audience', { aud: 'client-2' }],
    ['another issuer', { iss: 'https://evil.example' }],
    ['an expired token', { exp: exp - 3600 }],
  ])('rejects %s', async (_name, change) => {
    await expect(
      verifier.verify(signJws({ ...valid, ...change }, privateKey, 'RS256', 'g1')),
    ).resolves.toBeUndefined();
  });

  it('rejects a token signed by another key and every token when no client id is configured', async () => {
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    await expect(verifier.verify(signJws(valid, other, 'RS256', 'g1'))).resolves.toBeUndefined();
    const unconfigured = GoogleJwksIdTokenVerifier.forTesting([], fetchJson);
    await expect(
      unconfigured.verify(signJws(valid, privateKey, 'RS256', 'g1')),
    ).resolves.toBeUndefined();
  });
});

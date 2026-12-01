import { corsOrigins, validateEnvironment } from '../../packages/shared/src/config/environment';

const valid = {
  NODE_ENV: 'development',
  PORT: '3000',
  DATABASE_URL: 'postgresql://user:secret@localhost:5432/db',
  SWAGGER_ENABLED: 'true',
  CORS_ORIGINS: 'http://localhost:8080, https://dashboard.example',
};

describe('validateEnvironment', () => {
  it('accepts a valid configuration and converts types', () => {
    const environment = validateEnvironment(valid);
    expect(environment.PORT).toBe(3000);
    expect(environment.SWAGGER_ENABLED).toBe(true);
    expect(corsOrigins(environment)).toEqual([
      'http://localhost:8080',
      'https://dashboard.example',
    ]);
  });

  it('rejects a missing or non-PostgreSQL DATABASE_URL without echoing values', () => {
    expect(() =>
      validateEnvironment({ ...valid, DATABASE_URL: 'mysql://user:secret@h/db' }),
    ).toThrow(/DATABASE_URL/);
    try {
      validateEnvironment({ ...valid, DATABASE_URL: 'mysql://user:secret@h/db' });
    } catch (error) {
      expect(String(error)).not.toContain('secret');
    }
  });

  it('rejects an unknown NODE_ENV and an invalid port', () => {
    expect(() => validateEnvironment({ ...valid, NODE_ENV: 'local' })).toThrow(/NODE_ENV/);
    expect(() => validateEnvironment({ ...valid, PORT: '70000' })).toThrow(/PORT/);
  });

  it('forbids Swagger in production', () => {
    expect(() =>
      validateEnvironment({ ...valid, NODE_ENV: 'production', SWAGGER_ENABLED: 'true' }),
    ).toThrow(/SWAGGER_ENABLED/);
  });

  it('defaults Swagger to disabled and CORS to no origins', () => {
    const environment = validateEnvironment({
      NODE_ENV: 'test',
      DATABASE_URL: valid.DATABASE_URL,
    });
    expect(environment.SWAGGER_ENABLED).toBe(false);
    expect(corsOrigins(environment)).toEqual([]);
  });

  it('applies the approved authentication defaults (D-A4)', () => {
    const environment = validateEnvironment({ NODE_ENV: 'test', DATABASE_URL: valid.DATABASE_URL });
    expect(environment.AUTH_ACCESS_TOKEN_TTL_SECONDS).toBe(600);
    expect(environment.AUTH_CUSTOMER_REFRESH_IDLE_SECONDS).toBe(30 * 24 * 3600);
    expect(environment.AUTH_CUSTOMER_REFRESH_ABSOLUTE_SECONDS).toBe(90 * 24 * 3600);
    expect(environment.AUTH_MANAGEMENT_REFRESH_IDLE_SECONDS).toBe(12 * 3600);
    expect(environment.AUTH_MANAGEMENT_REFRESH_ABSOLUTE_SECONDS).toBe(7 * 24 * 3600);
    expect(environment.MANAGEMENT_COOKIE_SECURE).toBe(true);
  });

  describe('outside development and test', () => {
    const deployed = {
      ...valid,
      NODE_ENV: 'production',
      SWAGGER_ENABLED: 'false',
      CORS_ORIGINS: 'https://dashboard.example',
      AUTH_JWT_PRIVATE_KEY: 'configured',
      MFA_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
    };

    it('accepts a complete configuration', () => {
      expect(() => validateEnvironment(deployed)).not.toThrow();
    });

    it('requires a 32-byte MFA encryption key', () => {
      expect(() => validateEnvironment({ ...deployed, MFA_ENCRYPTION_KEY: '' })).toThrow(
        /MFA_ENCRYPTION_KEY/,
      );
      expect(() =>
        validateEnvironment({
          ...deployed,
          MFA_ENCRYPTION_KEY: Buffer.alloc(16).toString('base64'),
        }),
      ).toThrow(/32 bytes/);
    });

    it('requires a signing key, a Secure cookie and https origins', () => {
      expect(() => validateEnvironment({ ...deployed, AUTH_JWT_PRIVATE_KEY: '' })).toThrow(
        /AUTH_JWT_PRIVATE_KEY/,
      );
      expect(() => validateEnvironment({ ...deployed, MANAGEMENT_COOKIE_SECURE: 'false' })).toThrow(
        /MANAGEMENT_COOKIE_SECURE/,
      );
      expect(() =>
        validateEnvironment({ ...deployed, CORS_ORIGINS: 'http://dashboard.example' }),
      ).toThrow(/CORS_ORIGINS/);
    });
  });

  it('rejects an idle lifetime longer than the absolute lifetime', () => {
    expect(() =>
      validateEnvironment({
        ...valid,
        AUTH_MANAGEMENT_REFRESH_IDLE_SECONDS: '700000',
        AUTH_MANAGEMENT_REFRESH_ABSOLUTE_SECONDS: '600000',
      }),
    ).toThrow(/idle/);
  });
});

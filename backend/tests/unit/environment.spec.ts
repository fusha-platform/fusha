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
});

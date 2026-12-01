// Test defaults. Integration runs override DATABASE_URL to point at a real PostgreSQL.
process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '3000';
process.env.DATABASE_URL ??=
  'postgresql://fusha:fusha_local_only@localhost:5432/fusha?schema=public';
process.env.SWAGGER_ENABLED ??= 'false';
process.env.CORS_ORIGINS ??= 'http://localhost:8080';

process.env.OUTBOX_DISPATCHER_ENABLED ??= 'false';
process.env.MANAGEMENT_COOKIE_SECURE ??= 'false';
// A fixed, test-only key: TOTP secrets survive across test app instances.
process.env.MFA_ENCRYPTION_KEY ??= Buffer.alloc(32, 7).toString('base64');

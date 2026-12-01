import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './test-app';

/**
 * Management cookie and CSRF transport rules that hold before any database access (D-A1). The
 * full flows run against PostgreSQL in tests/integration/management-auth.spec.ts.
 */
describe('Management auth transport (no database)', () => {
  let app: INestApplication;
  const ORIGIN = 'http://localhost:8080';

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  const cookieOperations = [
    { path: '/api/v1/management/auth/sign-in', body: { email: 'a@example.com', password: 'x' } },
    { path: '/api/v1/management/auth/google', body: { idToken: 'x' } },
    { path: '/api/v1/management/auth/refresh', body: undefined },
    { path: '/api/v1/management/auth/sign-out', body: undefined },
    {
      path: '/api/v1/management/auth/mfa/verify',
      body: { challengeToken: 'x', code: '123456' },
    },
  ];

  it.each(cookieOperations)('$path requires the CSRF header', async ({ path, body }) => {
    const response = await request(app.getHttpServer()).post(path).set('Origin', ORIGIN).send(body);
    expect(response.status).toBe(403);
    expect(response.body.code).toBe('csrf_check_failed');
  });

  it.each(cookieOperations)('$path requires an exact allowed Origin', async ({ path, body }) => {
    for (const origin of [
      undefined,
      'http://localhost:8081',
      'http://localhost:8080.evil.example',
    ]) {
      const call = request(app.getHttpServer()).post(path).set('X-CSRF-Protection', '1');
      if (origin) call.set('Origin', origin);
      const response = await call.send(body);
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('csrf_check_failed');
    }
  });

  it('rejects a wrong CSRF header value', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/management/auth/refresh')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Protection', 'yes');
    expect(response.body.code).toBe('csrf_check_failed');
  });

  it('answers refresh without a cookie with invalid_refresh_token and clears the cookie', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/management/auth/refresh')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Protection', '1');
    expect(response.status).toBe(401);
    expect(response.body.code).toBe('invalid_refresh_token');
    expect(response.headers['set-cookie']?.[0]).toMatch(
      /^fusha_mgmt_rt=; Path=\/api\/v1\/management\/auth; Expires=Thu, 01 Jan 1970.*HttpOnly; SameSite=Strict$/,
    );
  });

  it('lets the preflight allow the CSRF header for the dashboard origin only', async () => {
    const allowed = await request(app.getHttpServer())
      .options('/api/v1/management/auth/refresh')
      .set('Origin', ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'x-csrf-protection');
    expect(allowed.headers['access-control-allow-origin']).toBe(ORIGIN);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    const denied = await request(app.getHttpServer())
      .options('/api/v1/management/auth/refresh')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'POST');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('keeps bearer-only Management routes closed without a token', async () => {
    for (const [method, path] of [
      ['get', '/api/v1/management/me'],
      ['post', '/api/v1/management/auth/sign-out-all'],
      ['post', '/api/v1/management/auth/email-verification/resend'],
    ] as const) {
      const response = await request(app.getHttpServer())[method](path);
      expect(response.status).toBe(401);
      expect(response.body.code).toBe('unauthenticated');
    }
  });

  it('validates sign-up input and rejects unknown fields such as a role', async () => {
    const short = await request(app.getHttpServer())
      .post('/api/v1/management/auth/sign-up')
      .send({ email: 'a@example.com', password: 'short' });
    expect(short.body.code).toBe('validation_failed');
    const role = await request(app.getHttpServer())
      .post('/api/v1/management/auth/sign-up')
      .send({ email: 'a@example.com', password: 'long enough password', role: 'Admin' });
    expect(role.body.code).toBe('unknown_field');
  });
});

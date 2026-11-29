import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { IsEmail, IsString, MaxLength } from 'class-validator';
import request from 'supertest';
import { Public } from '../../packages/shared/src/auth/public.decorator';
import type { FakePrisma } from './test-app';
import { API_APPLICATIONS, createTestApp } from './test-app';

class EchoRequest {
  @IsEmail()
  email!: string;

  @IsString()
  @MaxLength(10)
  name!: string;
}

/** Test-only routes that exercise the global pipeline. Not part of the product API. */
@Controller('foundation-test')
class FoundationTestController {
  @Get('protected')
  public protectedRoute(): { ok: boolean } {
    return { ok: true };
  }

  @Public()
  @Post('echo')
  @HttpCode(200)
  public echo(@Body() body: EchoRequest): EchoRequest {
    return body;
  }

  @Public()
  @Get('boom')
  public boom(): never {
    throw new Error('internal detail that must not leak');
  }
}

function expectProblem(response: request.Response, status: number, code: string): void {
  expect(response.status).toBe(status);
  expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
  expect(response.body).toMatchObject({ type: 'about:blank', status, code });
  expect(typeof response.body.requestId).toBe('string');
  expect(response.headers['x-request-id']).toBe(response.body.requestId);
}

describe.each(API_APPLICATIONS)('HTTP foundation ($name)', ({ rootModule }) => {
  let app: INestApplication;
  let prisma: FakePrisma;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp(rootModule, [FoundationTestController]));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('health', () => {
    it('reports liveness outside /api/v1', async () => {
      const response = await request(app.getHttpServer()).get('/health/live').expect(200);
      expect(response.body).toEqual({ status: 'ok' });
      expect(response.headers['x-request-id']).toBeDefined();
    });

    it('reports readiness when the database is reachable', async () => {
      prisma.isReachable.mockResolvedValueOnce(true);
      await request(app.getHttpServer()).get('/health/ready').expect(200, { status: 'ok' });
    });

    it('returns a retryable 503 problem when the database is unreachable', async () => {
      prisma.isReachable.mockResolvedValueOnce(false);
      const response = await request(app.getHttpServer()).get('/health/ready');
      expectProblem(response, 503, 'service_unavailable');
      expect(response.body.retryable).toBe(true);
    });

    it('is not exposed under the versioned prefix', async () => {
      const response = await request(app.getHttpServer()).get('/api/v1/health/live');
      expectProblem(response, 404, 'not_found');
    });
  });

  describe('versioning and authentication', () => {
    it('serves product routes under /api/v1 only', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/foundation-test/echo')
        .send({ email: 'a@example.com', name: 'Fusha' });
      expect(response.status).toBe(200);
      const unversioned = await request(app.getHttpServer())
        .post('/foundation-test/echo')
        .send({ email: 'a@example.com', name: 'Fusha' });
      expectProblem(unversioned, 404, 'not_found');
    });

    it('denies non-public routes by default', async () => {
      const response = await request(app.getHttpServer()).get('/api/v1/foundation-test/protected');
      expectProblem(response, 401, 'unauthenticated');
    });

    it('does not accept a bearer token while no verifier exists', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/foundation-test/protected')
        .set('Authorization', 'Bearer forged-token');
      expectProblem(response, 401, 'unauthenticated');
    });
  });

  describe('validation and errors', () => {
    it('rejects invalid fields with validation_failed', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/foundation-test/echo')
        .send({ email: 'not-an-email', name: 'Fusha' });
      expectProblem(response, 400, 'validation_failed');
      expect(response.body.errors).toEqual([{ field: 'email', code: 'isEmail' }]);
    });

    it('rejects unknown fields with unknown_field', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/foundation-test/echo')
        .send({ email: 'a@example.com', name: 'Fusha', role: 'SuperAdmin' });
      expectProblem(response, 400, 'unknown_field');
      expect(response.body.errors).toEqual([{ field: 'role', code: 'unknown_field' }]);
    });

    it('maps malformed JSON to malformed_request', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/foundation-test/echo')
        .set('Content-Type', 'application/json')
        .send('{"email":');
      expectProblem(response, 400, 'malformed_request');
    });

    it('returns a generic 500 without internal details', async () => {
      const response = await request(app.getHttpServer()).get('/api/v1/foundation-test/boom');
      expectProblem(response, 500, 'internal_error');
      expect(JSON.stringify(response.body)).not.toContain('internal detail');
    });

    it('returns not_found for unknown routes', async () => {
      const response = await request(app.getHttpServer()).get('/api/v1/does-not-exist');
      expectProblem(response, 404, 'not_found');
    });

    it('echoes a well-formed client request id', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/foundation-test/protected')
        .set('X-Request-Id', 'client-request-0001');
      expect(response.body.requestId).toBe('client-request-0001');
    });
  });
});

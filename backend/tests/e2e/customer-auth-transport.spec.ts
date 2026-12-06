import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { parse } from 'yaml';
import { createTestApp } from './test-app';

type Operation = { security?: unknown[]; operationId: string };
const CONTRACTS = join(__dirname, '../../contracts/openapi/v1');

/** Customer auth operations from the contract, split into public and Bearer-protected. */
function customerAuthOperations(): { method: string; path: string; isPublic: boolean }[] {
  const root = parse(readFileSync(join(CONTRACTS, 'customer.yaml'), 'utf8')) as {
    paths: Record<string, { $ref?: string }>;
  };
  return Object.entries(root.paths).flatMap(([path, item]) => {
    const [file = '', pointer = ''] = (item.$ref ?? '').split('#');
    if (!file.endsWith('auth.yaml')) return [];
    const shared = parse(readFileSync(join(CONTRACTS, file), 'utf8')) as Record<
      string,
      Record<string, Operation>
    >;
    return Object.entries(shared[pointer.replace(/^\//, '')] ?? {}).map(([method, operation]) => ({
      method,
      path,
      isPublic: Array.isArray(operation.security) && operation.security.length === 0,
    }));
  });
}

/** Customer auth rules that hold before any database access. Full flows: tests/integration/customer-auth.spec.ts. */
describe('Customer auth transport (no database)', () => {
  let app: INestApplication;
  const operations = customerAuthOperations();
  const protectedOperations = operations.filter((operation) => !operation.isPublic);

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('covers the whole Customer auth contract', () => {
    expect(operations).toHaveLength(13);
    expect(protectedOperations.map((operation) => operation.path).sort()).toEqual([
      '/api/v1/customer/auth/email-verification/resend',
      '/api/v1/customer/auth/sign-out-all',
      '/api/v1/customer/me',
    ]);
  });

  it.each(protectedOperations)(
    '$method $path refuses anonymous, forged and non-Bearer callers',
    async ({ method, path }) => {
      const server = app.getHttpServer();
      const call = (): request.Test =>
        method === 'get' ? request(server).get(path) : request(server).post(path);
      for (const authorization of [undefined, 'Bearer forged.token.value', 'Basic abc']) {
        const pending = call();
        const response = await (authorization
          ? pending.set('Authorization', authorization)
          : pending);
        expect(response.status).toBe(401);
        expect(response.body.code).toBe('unauthenticated');
      }
    },
  );

  it.each(operations.filter((operation) => operation.isPublic))(
    '$path is public: it validates the body instead of asking for a token',
    async ({ path }) => {
      const response = await request(app.getHttpServer())
        .post(path)
        .send({ unexpectedField: true });
      expect(response.status).toBe(400);
      expect(['validation_failed', 'unknown_field']).toContain(response.body.code);
      expect(response.headers['set-cookie']).toBeUndefined();
    },
  );

  it('keeps discovery public for guests', async () => {
    for (const path of ['activities', 'activity-categories', 'stories', 'banners']) {
      const response = await request(app.getHttpServer()).get(`/api/v1/customer/${path}`);
      expect(response.status).not.toBe(401);
    }
  });

  it('never asks for the CSRF header or an Origin on Customer routes', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/customer/auth/refresh')
      .send({ unexpectedField: true });
    expect(['validation_failed', 'unknown_field']).toContain(response.body.code);
  });
});

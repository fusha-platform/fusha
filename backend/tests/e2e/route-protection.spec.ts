import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { parse } from 'yaml';
import { createTestApp } from './test-app';

type Operation = { security?: unknown[]; operationId: string };
const CONTRACTS = join(__dirname, '../../contracts/openapi/v1');
const SAMPLE_ID = '3f1c2b7e-8d4a-4c1e-9b2f-6a7d8e9f0a1b';

/** Every Management operation that is not explicitly public, read straight from the contract. */
function protectedOperations(): { method: string; path: string; operationId: string }[] {
  const root = parse(readFileSync(join(CONTRACTS, 'management.yaml'), 'utf8')) as {
    paths: Record<string, { $ref?: string }>;
  };
  return Object.entries(root.paths).flatMap(([path, item]) => {
    const [file = '', pointer = ''] = (item.$ref ?? '').split('#');
    if (!file) return [];
    const shared = parse(readFileSync(join(CONTRACTS, file), 'utf8')) as Record<
      string,
      Record<string, Operation>
    >;
    const resolved = shared[pointer.replace(/^\//, '')] ?? {};
    return (
      Object.entries(resolved)
        // No `security` means the document default, Bearer. Cookie and public operations are excluded.
        .filter(([, operation]) => operation.security === undefined)
        .map(([method, operation]) => ({
          method,
          path: path.replace(/\{[^}]+\}/g, SAMPLE_ID),
          operationId: operation.operationId,
        }))
    );
  });
}

/**
 * Fail-closed check for every protected Management operation in the contract: without a Bearer
 * token, and with a forged one, the answer is 401 before any guard or handler touches data.
 * Runs without a database.
 */
describe('Management route protection (from the contract)', () => {
  let app: INestApplication;
  const operations = protectedOperations();

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('covers the Identity & Providers operations', () => {
    expect(operations.length).toBeGreaterThanOrEqual(36);
  });

  it.each(operations)(
    '$operationId refuses anonymous and forged callers',
    async ({ method, path }) => {
      const call = (token?: string) => {
        const pending = (
          request(app.getHttpServer()) as unknown as Record<string, (p: string) => request.Test>
        )[method]!(path);
        return token ? pending.set('Authorization', `Bearer ${token}`) : pending;
      };
      for (const response of [await call(), await call('forged.token.value')]) {
        expect(response.status).toBe(401);
        expect(response.body.code).toBe('unauthenticated');
      }
    },
  );
});

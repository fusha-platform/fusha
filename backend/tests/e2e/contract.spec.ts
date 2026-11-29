import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { parse } from 'yaml';
import { buildOpenApiDocument } from '../../packages/shared/src/platform/app.setup';
import { API_APPLICATIONS, createTestApp } from './test-app';

type Operation = { 'x-status'?: string; operationId?: string };
type Document = { paths: Record<string, Record<string, Operation>> };

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function operations(document: Document, includeDrafts: boolean): Map<string, string | undefined> {
  const result = new Map<string, string | undefined>();
  for (const [path, item] of Object.entries(document.paths)) {
    for (const method of METHODS) {
      const operation = item[method];
      if (!operation) continue;
      if (!includeDrafts && operation['x-status'] === 'draft') continue;
      result.set(`${method.toUpperCase()} ${path}`, operation.operationId);
    }
  }
  return result;
}

const HEALTH_OPERATIONS = ['GET /health/live', 'GET /health/ready'];

describe('API contract conformance', () => {
  const contract = parse(
    readFileSync(join(__dirname, '../../contracts/openapi/v1/openapi.yaml'), 'utf8'),
  ) as Document;
  const frozen = operations(contract, false);
  const drafts = [...operations(contract, true).keys()].filter((key) => !frozen.has(key));
  const implementedByApp = new Map<string, Map<string, string | undefined>>();
  const apps: INestApplication[] = [];

  beforeAll(async () => {
    for (const { name, rootModule } of API_APPLICATIONS) {
      const { app } = await createTestApp(rootModule);
      apps.push(app);
      implementedByApp.set(
        name,
        operations(buildOpenApiDocument(app) as unknown as Document, true),
      );
    }
  });

  afterAll(async () => {
    await Promise.all(apps.map((app) => app.close()));
  });

  it('implements exactly the non-draft operations across the API applications', () => {
    const union = new Set([...implementedByApp.values()].flatMap((ops) => [...ops.keys()]));
    expect([...union].sort()).toEqual([...frozen.keys()].sort());
  });

  it.each(API_APPLICATIONS.map(({ name }) => name))(
    '%s implements only non-draft contract operations, with matching operationIds',
    (name) => {
      const implemented = implementedByApp.get(name)!;
      for (const [key, operationId] of implemented) {
        expect(frozen.has(key)).toBe(true);
        expect(operationId).toBe(frozen.get(key));
      }
    },
  );

  it.each(API_APPLICATIONS.map(({ name }) => name))(
    '%s serves the operational health probes',
    (name) => {
      const implemented = implementedByApp.get(name)!;
      for (const key of HEALTH_OPERATIONS) {
        expect(implemented.get(key)).toBe(frozen.get(key));
      }
    },
  );

  it('does not implement any draft operation', () => {
    expect(drafts.length).toBeGreaterThan(0);
    for (const implemented of implementedByApp.values()) {
      for (const draft of drafts) {
        expect(implemented.has(draft)).toBe(false);
      }
    }
  });
});

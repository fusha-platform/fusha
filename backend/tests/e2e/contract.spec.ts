import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { parse } from 'yaml';
import { API_SURFACES } from '../../apps/server/src/api-surfaces';
import { buildOpenApiDocument } from '../../packages/shared/src/platform/app.setup';
import { createTestApp } from './test-app';

type Operation = { 'x-status'?: string; operationId?: string };
type PathItem = Record<string, Operation> & { $ref?: string };
type Document = { paths: Record<string, PathItem> };

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const CONTRACTS = join(__dirname, '../../contracts/openapi/v1');
const HEALTH_OPERATIONS = ['GET /health/live', 'GET /health/ready'];
const SURFACE_PREFIX: Record<string, string> = {
  customer: '/api/v1/customer/',
  management: '/api/v1/management/',
};

/** Loads a contract document and resolves path-item `$ref`s into the shared files. */
function loadContract(file: string): Document {
  const path = join(CONTRACTS, file);
  const document = parse(readFileSync(path, 'utf8')) as Document;
  for (const [key, item] of Object.entries(document.paths)) {
    if (!item.$ref) continue;
    const [target, pointer = ''] = item.$ref.split('#');
    const shared = parse(readFileSync(resolve(dirname(path), target ?? ''), 'utf8')) as unknown;
    const resolved = pointer
      .split('/')
      .filter((segment) => segment.length > 0)
      .reduce<unknown>((node, segment) => (node as Record<string, unknown>)[segment], shared);
    document.paths[key] = resolved as PathItem;
  }
  return document;
}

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

describe('API contract conformance', () => {
  let app: INestApplication;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  describe.each(API_SURFACES.map((surface) => [surface.name, surface] as const))(
    '%s surface',
    (name, surface) => {
      const contract = loadContract(`${name}.yaml`);
      const frozen = operations(contract, false);
      const all = operations(contract, true);

      it('implements exactly the non-draft operations of its contract, with matching operationIds', () => {
        const implemented = operations(
          buildOpenApiDocument(app, surface) as unknown as Document,
          true,
        );
        expect([...implemented.keys()].sort()).toEqual([...frozen.keys()].sort());
        for (const [key, operationId] of frozen) {
          expect(implemented.get(key)).toBe(operationId);
        }
      });

      it('does not implement any draft operation', () => {
        const implemented = operations(
          buildOpenApiDocument(app, surface) as unknown as Document,
          true,
        );
        // The Management contract has no drafts left; the Customer auth operations stay draft until A6.
        const drafts = [...all.keys()].filter((key) => !frozen.has(key));
        for (const draft of drafts) {
          expect(implemented.has(draft)).toBe(false);
        }
      });

      it('keeps every product path under its own prefix, plus the health probes', () => {
        for (const key of all.keys()) {
          const path = key.split(' ')[1] ?? '';
          expect(HEALTH_OPERATIONS.includes(key) || path.startsWith(SURFACE_PREFIX[name]!)).toBe(
            true,
          );
        }
        for (const key of HEALTH_OPERATIONS) {
          expect(frozen.has(key)).toBe(true);
        }
      });
    },
  );

  it('serves no route outside the API surfaces and the health probes', () => {
    const everything = operations(buildOpenApiDocument(app) as unknown as Document, true);
    const covered = new Set(
      API_SURFACES.flatMap((surface) => [
        ...operations(buildOpenApiDocument(app, surface) as unknown as Document, true).keys(),
      ]),
    );
    for (const key of everything.keys()) {
      expect(covered.has(key)).toBe(true);
    }
  });
});

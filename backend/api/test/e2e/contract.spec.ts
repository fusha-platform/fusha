import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { parse } from 'yaml';
import { buildOpenApiDocument } from '../../src/app.setup';
import { createTestApp } from './test-app';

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

describe('API contract conformance', () => {
  let app: INestApplication;
  const contract = parse(
    readFileSync(join(__dirname, '../../../../contracts/openapi/v1/openapi.yaml'), 'utf8'),
  ) as Document;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('implements exactly the non-draft operations in the contract, with matching operationIds', () => {
    const implemented = operations(buildOpenApiDocument(app) as unknown as Document, true);
    const frozen = operations(contract, false);
    expect([...implemented.keys()].sort()).toEqual([...frozen.keys()].sort());
    for (const [key, operationId] of frozen) {
      expect(implemented.get(key)).toBe(operationId);
    }
  });

  it('does not implement any draft operation', () => {
    const implemented = operations(buildOpenApiDocument(app) as unknown as Document, true);
    const drafts = [...operations(contract, true).keys()].filter(
      (key) => !operations(contract, false).has(key),
    );
    expect(drafts.length).toBeGreaterThan(0);
    for (const draft of drafts) {
      expect(implemented.has(draft)).toBe(false);
    }
  });
});

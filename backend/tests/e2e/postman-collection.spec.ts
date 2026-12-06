import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { API_SURFACES } from '../../apps/server/src/api-surfaces';
import { buildOpenApiDocument } from '../../packages/shared/src/platform/app.setup';
import {
  buildCollection,
  buildEnvironment,
  CUSTOMER_FOLDER,
  customerOperations,
  ENVIRONMENT_VARIABLES,
  FOLDERS,
  managementOperations,
} from '../../tools/postman/collection';
import { createTestApp } from './test-app';

type Item = {
  name: string;
  item?: Item[];
  request?: {
    method: string;
    header: { key: string; value: string }[];
    url: { path: string[] };
    auth?: { type: string };
    body?: { raw: string };
  };
  event?: { listen: string; script: { exec: string[] } }[];
};

const POSTMAN = join(__dirname, '../../postman');
const read = (file: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(POSTMAN, file), 'utf8')) as Record<string, unknown>;
const collection = read('Fusha API.postman_collection.json');
const environment = read('Fusha Local.postman_environment.json');
const folders = collection.item as Item[];
const customerRequests = folders.find((folder) => folder.name === CUSTOMER_FOLDER)?.item ?? [];
const requests = folders
  .filter((folder) => folder.name !== CUSTOMER_FOLDER)
  .flatMap((folder) => folder.item ?? []);
const allRequests = [...requests, ...customerRequests];
const key = (method: string, path: string): string =>
  `${method.toUpperCase()} ${path.replace(/\{\{?([^}]+)\}?\}/g, '{$1}')}`;

/**
 * The Postman collection is generated from the Management contract (`npm run postman:generate`)
 * and must stay in sync with it and with the routes the server actually implements.
 */
describe('Postman collection', () => {
  let app: INestApplication;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('is up to date with the OpenAPI contract (regenerate with npm run postman:generate)', () => {
    expect(collection).toEqual(buildCollection());
    expect(environment).toEqual(buildEnvironment());
  });

  it('is a v2.1 collection with the agreed folders', () => {
    expect((collection.info as { schema: string }).schema).toBe(
      'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    );
    expect((collection.item as Item[]).map((folder) => folder.name)).toEqual([
      ...Object.values(FOLDERS),
      CUSTOMER_FOLDER,
    ]);
  });

  it('has exactly one request per implemented route, matching the server', () => {
    const fromCollection = requests.map((item) =>
      key(item.request!.method, `/${item.request!.url.path.join('/')}`),
    );
    const implementedOf = (name: string, only: (path: string) => boolean): string[] =>
      Object.entries(
        buildOpenApiDocument(
          app,
          API_SURFACES.find((surface) => surface.name === name),
        ).paths as Record<string, Record<string, unknown>>,
      )
        .filter(([path]) => only(path))
        .flatMap(([path, item]) => Object.keys(item).map((method) => key(method, path)));
    expect(fromCollection.sort()).toEqual(implementedOf('management', () => true).sort());
    expect(new Set(fromCollection).size).toBe(fromCollection.length);
    expect(managementOperations()).toHaveLength(requests.length);

    const customerCollection = customerRequests.map((item) =>
      key(item.request!.method, `/${item.request!.url.path.join('/')}`),
    );
    expect(customerCollection.sort()).toEqual(
      implementedOf('customer', (path) => /\/(auth\/|me$)/.test(path)).sort(),
    );
    expect(customerOperations()).toHaveLength(customerRequests.length);
  });

  it('gives every request a test script that checks the status code', () => {
    for (const item of allRequests) {
      const script = item.event?.find((event) => event.listen === 'test')?.script.exec.join('\n');
      expect(script).toMatch(
        /pm\.response\.to\.have\.status\(\d{3}\)|to\.be\.oneOf\(\[\d{3}(, \d{3})+\]\)/,
      );
    }
  });

  it('respects the cookie transport: CSRF header and Origin, no auth header, no refresh token in bodies', () => {
    const cookieOperations = [
      'auth/sign-in',
      'auth/google',
      'auth/refresh',
      'auth/sign-out',
      'auth/mfa/verify',
    ];
    for (const item of requests) {
      const path = item.request!.url.path.join('/');
      const headers = Object.fromEntries(item.request!.header.map((h) => [h.key, h.value]));
      expect(headers.Cookie).toBeUndefined();
      if (cookieOperations.some((suffix) => path.endsWith(suffix))) {
        expect(headers).toMatchObject({ 'X-CSRF-Protection': '1', Origin: '{{origin}}' });
        expect(item.request!.auth).toEqual({ type: 'noauth' });
      }
      expect(item.request!.body?.raw ?? '').not.toMatch(/refreshToken/);
    }
  });

  it('respects the Customer transport: tokens in bodies, no cookie, no CSRF header, no Origin', () => {
    for (const item of customerRequests) {
      const headers = Object.fromEntries(item.request!.header.map((h) => [h.key, h.value]));
      expect(headers.Cookie).toBeUndefined();
      expect(headers['X-CSRF-Protection']).toBeUndefined();
      expect(headers.Origin).toBeUndefined();
    }
    const refresh = customerRequests.find((item) => item.request!.url.path.includes('refresh'));
    expect(JSON.parse(refresh!.request!.body!.raw)).toEqual({ refreshToken: '{{refreshToken}}' });
  });

  it('contains no secrets: credentials are variables and secret values are empty', () => {
    const text = JSON.stringify(collection);
    expect(text).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+/);
    for (const item of allRequests) {
      const body = JSON.parse(item.request!.body?.raw ?? '{}') as Record<string, unknown>;
      for (const field of ['password', 'newPassword', 'token', 'idToken', 'refreshToken']) {
        if (field in body) expect(body[field]).toMatch(/^\{\{\w+\}\}$/);
      }
    }
    const values = environment.values as { key: string; value: string; type: string }[];
    expect(values.map((v) => v.key)).toEqual(ENVIRONMENT_VARIABLES.map((v) => v.key));
    for (const variable of values.filter((v) => v.type === 'secret')) {
      expect(variable.value).toBe('');
    }
    expect(values.find((v) => v.key === 'baseUrl')?.value).toBe('http://localhost:3000');
  });
});

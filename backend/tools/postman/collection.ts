import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parse } from 'yaml';

/**
 * Builds the Postman collection and environment template from the OpenAPI contracts: every
 * Management operation (`contracts/openapi/v1/management.yaml`) and the Customer authentication
 * operations (`contracts/openapi/v1/customer.yaml`, tag `auth`). The contract stays the only API specification: the
 * collection is generated, committed for convenience, and a unit test fails when it drifts.
 *
 * Only implemented (non-draft) operations are included. Customer discovery is public and is not
 * part of the collection yet.
 */

type Json = Record<string, unknown>;
type Operation = {
  operationId: string;
  summary: string;
  description?: string;
  tags: string[];
  security?: Json[];
  parameters?: Json[];
  requestBody?: Json;
  responses: Record<string, Json>;
  'x-status'?: string;
};

// npm scripts and Jest both run from backend/.
const ROOT = process.cwd();
const CONTRACT = join(ROOT, 'contracts/openapi/v1/management.yaml');
const CUSTOMER_CONTRACT = join(ROOT, 'contracts/openapi/v1/customer.yaml');

export const CUSTOMER_FOLDER = 'Customer Authentication';
const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

/** Postman folders, in display order, by contract tag. */
export const FOLDERS: Record<string, string> = {
  auth: 'Authentication',
  identity: 'Identity',
  'platform-administration': 'Platform Administration',
  organizations: 'Organizations',
  memberships: 'Memberships',
  activities: 'Activities',
  media: 'Media',
  stories: 'Stories',
  'platform-promotions': 'Platform Promotions',
  'provider-applications': 'Provider Applications',
  health: 'Health',
};

/** Environment variables. Secrets are typed `secret` and always empty in the template. */
export const ENVIRONMENT_VARIABLES: { key: string; value: string; type: 'default' | 'secret' }[] = [
  { key: 'baseUrl', value: 'http://localhost:3000', type: 'default' },
  { key: 'origin', value: 'http://localhost:8080', type: 'default' },
  { key: 'email', value: '', type: 'default' },
  { key: 'password', value: '', type: 'secret' },
  { key: 'newPassword', value: '', type: 'secret' },
  { key: 'emailToken', value: '', type: 'secret' },
  { key: 'googleIdToken', value: '', type: 'secret' },
  { key: 'appleIdToken', value: '', type: 'secret' },
  { key: 'refreshToken', value: '', type: 'secret' },
  { key: 'accessToken', value: '', type: 'secret' },
  { key: 'inviteEmail', value: '', type: 'default' },
  { key: 'lookupEmail', value: '', type: 'default' },
  { key: 'targetUserId', value: '', type: 'default' },
  { key: 'userId', value: '', type: 'default' },
  { key: 'applicationId', value: '', type: 'default' },
  { key: 'organizationId', value: '', type: 'default' },
  { key: 'membershipId', value: '', type: 'default' },
  { key: 'branchId', value: '', type: 'default' },
  { key: 'activityId', value: '', type: 'default' },
  { key: 'storyId', value: '', type: 'default' },
  { key: 'bannerId', value: '', type: 'default' },
  { key: 'locale', value: 'ar-PS', type: 'default' },
  { key: 'categoryId', value: '', type: 'default' },
  { key: 'requestId', value: '', type: 'default' },
  { key: 'challengeToken', value: '', type: 'secret' },
  { key: 'totpCode', value: '', type: 'secret' },
  { key: 'recoveryCode', value: '', type: 'secret' },
];

/** Request-body fields replaced by environment variables, so no credential is ever stored. */
const BODY_VARIABLES: Record<string, Record<string, string>> = {
  signUpWithPassword: { email: '{{email}}', password: '{{password}}' },
  signInWithPassword: { email: '{{email}}', password: '{{password}}' },
  signInWithGoogle: { idToken: '{{googleIdToken}}' },
  'customer.signInWithApple': { idToken: '{{appleIdToken}}' },
  'customer.refreshSession': { refreshToken: '{{refreshToken}}' },
  'customer.signOut': { refreshToken: '{{refreshToken}}' },
  confirmEmailVerification: { token: '{{emailToken}}' },
  requestPasswordReset: { email: '{{email}}' },
  confirmPasswordReset: { token: '{{emailToken}}', newPassword: '{{newPassword}}' },
  inviteMember: { email: '{{inviteEmail}}' },
  createPlatformRoleRequest: { targetUserId: '{{targetUserId}}' },
  verifyMfaChallenge: { challengeToken: '{{challengeToken}}', code: '{{totpCode}}' },
  confirmTotpEnrollment: { code: '{{totpCode}}' },
  regenerateRecoveryCodes: { code: '{{totpCode}}' },
  disableTotp: { code: '{{totpCode}}' },
  setActivityPrimaryCategory: { categoryId: '{{categoryId}}' },
};

/** Query parameters sent by default (others are listed but disabled). */
const QUERY_VALUES: Record<string, string> = { email: '{{lookupEmail}}' };

/** Values captured from responses into the environment, by operationId. */
const CUSTOMER_SESSION_CAPTURE = [
  "pm.environment.set('accessToken', json.accessToken);",
  "pm.environment.set('refreshToken', json.refreshToken);",
];

const CAPTURES: Record<string, string[]> = {
  'customer.signInWithPassword': CUSTOMER_SESSION_CAPTURE,
  'customer.signInWithGoogle': CUSTOMER_SESSION_CAPTURE,
  'customer.signInWithApple': CUSTOMER_SESSION_CAPTURE,
  'customer.refreshSession': CUSTOMER_SESSION_CAPTURE,
  'customer.verifyMfaChallenge': [
    ...CUSTOMER_SESSION_CAPTURE,
    "pm.environment.unset('challengeToken');",
  ],
  'customer.signInWithPassword@202': ["pm.environment.set('challengeToken', json.challengeToken);"],
  'customer.signInWithGoogle@202': ["pm.environment.set('challengeToken', json.challengeToken);"],
  'customer.signInWithApple@202': ["pm.environment.set('challengeToken', json.challengeToken);"],
  signInWithPassword: ["pm.environment.set('accessToken', json.accessToken);"],
  signInWithGoogle: ["pm.environment.set('accessToken', json.accessToken);"],
  refreshSession: ["pm.environment.set('accessToken', json.accessToken);"],
  verifyMfaChallenge: [
    "pm.environment.set('accessToken', json.accessToken);",
    "pm.environment.unset('challengeToken');",
  ],
  // A 202 sign-in answer carries the MFA challenge instead of a session.
  'signInWithPassword@202': ["pm.environment.set('challengeToken', json.challengeToken);"],
  'signInWithGoogle@202': ["pm.environment.set('challengeToken', json.challengeToken);"],
  createProviderApplication: ["pm.environment.set('applicationId', json.id);"],
  approveProviderApplication: [
    "if (json.organizationId) pm.environment.set('organizationId', json.organizationId);",
  ],
  listMyMemberships: [
    "const current = (json.items || []).find((m) => m.status === 'Active');",
    "if (current) pm.environment.set('organizationId', current.organization.id);",
    "const pending = (json.items || []).find((m) => m.status === 'Pending');",
    "if (pending) pm.environment.set('membershipId', pending.id);",
  ],
  inviteMember: ["pm.environment.set('membershipId', json.id);"],
  createBranch: ["pm.environment.set('branchId', json.id);"],
  createActivity: ["pm.environment.set('activityId', json.id);"],
  createStory: ["pm.environment.set('storyId', json.id);"],
  createPlatformStory: ["pm.environment.set('storyId', json.id);"],
  createPlatformBanner: ["pm.environment.set('bannerId', json.id);"],
  listActivityCategories: [
    "if (json.items.length) pm.environment.set('categoryId', json.items[0].id);",
  ],
  findUsers: [
    "if (json.items.length) { pm.environment.set('userId', json.items[0].id); pm.environment.set('targetUserId', json.items[0].id); }",
  ],
  createPlatformRoleRequest: ["pm.environment.set('requestId', json.id);"],
};

/** Operations whose session effects the user should know about, noted in the request description. */
const NOTES: Record<string, string> = {
  approveProviderApplication:
    "The applicant's access token becomes stale (authz_ver). Sign in again as the applicant afterwards.",
  acceptMembershipInvitation:
    'Your access token becomes stale (authz_ver). Run Refresh session or Sign in again afterwards.',
};

function loadYaml(path: string): Json {
  return parse(readFileSync(path, 'utf8')) as Json;
}

/** Resolves `$ref`s across the contract files (relative paths plus JSON pointers). */
function resolveRefs(node: unknown, file: string): unknown {
  if (Array.isArray(node)) return node.map((item) => resolveRefs(item, file));
  if (node === null || typeof node !== 'object') return node;
  const ref = (node as Json).$ref;
  if (typeof ref === 'string') {
    const [target = '', pointer = ''] = ref.split('#');
    const targetFile = target ? resolve(dirname(file), target) : file;
    const value = pointer
      .split('/')
      .filter((segment) => segment.length > 0)
      .reduce<unknown>((current, segment) => (current as Json)[segment], loadYaml(targetFile));
    return resolveRefs(value, targetFile);
  }
  return Object.fromEntries(
    Object.entries(node as Json).map(([key, value]) => [key, resolveRefs(value, file)]),
  );
}

interface ResolvedOperation {
  surface: 'management' | 'customer';
  method: string;
  path: string;
  operation: Operation;
}

function implementedOperations(
  file: string,
  surface: ResolvedOperation['surface'],
): ResolvedOperation[] {
  const document = resolveRefs(loadYaml(file), file) as {
    paths: Record<string, Record<string, Operation>>;
  };
  return Object.entries(document.paths).flatMap(([path, item]) =>
    METHODS.filter((method) => item[method] && item[method]['x-status'] !== 'draft').map(
      (method) => ({ surface, method, path, operation: item[method]! }),
    ),
  );
}

/** Every implemented (non-draft) operation of the Management contract, refs resolved. */
export function managementOperations(): ResolvedOperation[] {
  return implementedOperations(CONTRACT, 'management');
}

/** The implemented Customer authentication operations. Customer discovery is not in the collection. */
export function customerOperations(): ResolvedOperation[] {
  return implementedOperations(CUSTOMER_CONTRACT, 'customer').filter(
    (entry) => entry.operation.tags[0] === 'auth',
  );
}

const keyOf = (entry: ResolvedOperation, suffix = ''): string =>
  `${entry.surface === 'customer' ? 'customer.' : ''}${entry.operation.operationId}${suffix}`;

function successStatus(operation: Operation): string {
  return Object.keys(operation.responses).find((code) => code.startsWith('2')) ?? '200';
}

function jsonContent(response: Json | undefined): Json | undefined {
  const content = response?.content as Record<string, Json> | undefined;
  return content?.['application/json'] ?? content?.['application/problem+json'];
}

function exampleOf(media: Json | undefined): unknown {
  if (!media) return undefined;
  if (media.example !== undefined) return media.example;
  const examples = media.examples as Record<string, { value?: unknown }> | undefined;
  return examples ? Object.values(examples)[0]?.value : undefined;
}

function isCookieOperation(operation: Operation): boolean {
  return (operation.security ?? []).some((entry) => 'refreshCookie' in entry);
}

function needsCsrf(operation: Operation): boolean {
  return (operation.parameters ?? []).some((parameter) => parameter.name === 'X-CSRF-Protection');
}

function testScript(entry: ResolvedOperation): string[] {
  const { operation } = entry;
  const successes = Object.keys(operation.responses).filter((code) => code.startsWith('2'));
  const lines = [
    successes.length === 1
      ? `pm.test('status is ${successes[0]}', () => pm.response.to.have.status(${successes[0]}));`
      : `pm.test('status is one of ${successes.join(', ')}', () => pm.expect(pm.response.code).to.be.oneOf([${successes.join(', ')}]));`,
    'if (pm.response.code >= 400) {',
    "  pm.test('errors are Problem Details with a code', () => {",
    "    pm.expect(pm.response.headers.get('Content-Type')).to.include('application/problem+json');",
    "    pm.expect(pm.response.json()).to.have.property('code');",
    '  });',
    '}',
  ];
  successes.forEach((status, index) => {
    const schema = jsonContent(operation.responses[status])?.schema as Json | undefined;
    if (!schema) return;
    const required = (schema.required as string[] | undefined) ?? [];
    const captures = CAPTURES[index === 0 ? keyOf(entry) : keyOf(entry, `@${status}`)];
    lines.push(
      `if (pm.response.code === ${status}) {`,
      '  const json = pm.response.json();',
      `  pm.test('body has the contract fields', () => pm.expect(json).to.include.keys(${JSON.stringify(required)}));`,
    );
    if (required.includes('accessToken') && entry.surface === 'management') {
      lines.push(
        "  pm.test('refresh token is never in the body (cookie only)', () => pm.expect(json).to.not.have.property('refreshToken'));",
      );
    }
    lines.push(...(captures ?? []).map((line) => `  ${line}`), '}');
  });
  return lines;
}

function toPostmanPath(path: string): string {
  return path.replace(/\{([^}]+)\}/g, '{{$1}}');
}

function requestItem(entry: ResolvedOperation): Json {
  const { method, path, operation } = entry;
  const isPublic = Array.isArray(operation.security) && operation.security.length === 0;
  const headers: Json[] = [];
  if (operation.requestBody) headers.push({ key: 'Content-Type', value: 'application/json' });
  if (needsCsrf(operation)) {
    headers.push({ key: 'X-CSRF-Protection', value: '1' }, { key: 'Origin', value: '{{origin}}' });
  }
  if ((operation.parameters ?? []).some((parameter) => parameter.name === 'Accept-Language')) {
    headers.push({ key: 'Accept-Language', value: '{{locale}}' });
  }
  const query = (operation.parameters ?? [])
    .filter((parameter) => parameter.in === 'query')
    .map((parameter) => {
      const name = String(parameter.name);
      return {
        key: name,
        value: QUERY_VALUES[name] ?? '',
        disabled: !(name in QUERY_VALUES),
        description: String(parameter.description ?? ''),
      };
    });
  const pathPart = toPostmanPath(path);
  const raw = `{{baseUrl}}${pathPart}${
    query.length
      ? `?${query
          .filter((q) => !q.disabled)
          .map((q) => `${q.key}=${q.value}`)
          .join('&')}`
      : ''
  }`;
  const bodyExample = exampleOf(jsonContent(operation.requestBody as Json));
  const body =
    bodyExample === undefined
      ? undefined
      : {
          mode: 'raw',
          raw: JSON.stringify(
            {
              ...(bodyExample as Json),
              ...(BODY_VARIABLES[keyOf(entry)] ?? BODY_VARIABLES[operation.operationId] ?? {}),
            },
            null,
            2,
          ),
          options: { raw: { language: 'json' } },
        };
  const request: Json = {
    method: method.toUpperCase(),
    header: headers,
    url: {
      raw: raw.replace(/\?$/, ''),
      host: ['{{baseUrl}}'],
      path: pathPart.split('/').filter((segment) => segment.length > 0),
      ...(query.length ? { query } : {}),
    },
    description: [
      `\`${operation.operationId}\` — ${operation.description ?? operation.summary}`,
      NOTES[operation.operationId],
      isCookieOperation(operation)
        ? 'Uses the HttpOnly refresh cookie from the Postman cookie jar (set by Sign in). Never paste the refresh token anywhere.'
        : undefined,
    ]
      .filter((part) => part)
      .join('\n\n'),
    ...(body ? { body } : {}),
    auth: isPublic || isCookieOperation(operation) ? { type: 'noauth' } : undefined,
  };
  if (request.auth === undefined) delete request.auth;

  const responses = Object.entries(operation.responses)
    .filter(
      ([code]) =>
        code === successStatus(operation) || ['400', '401', '403', '404', '409'].includes(code),
    )
    .map(([code, response]) => {
      const example = exampleOf(jsonContent(response));
      const problem = Boolean((response.content as Json | undefined)?.['application/problem+json']);
      return {
        name: `${code} ${String(response.description ?? '').split('\n')[0]}`.trim(),
        originalRequest: { method: method.toUpperCase(), url: request.url },
        status: code,
        code: Number(code),
        header:
          example === undefined
            ? []
            : [
                {
                  key: 'Content-Type',
                  value: problem ? 'application/problem+json' : 'application/json',
                },
              ],
        body: example === undefined ? '' : JSON.stringify(example, null, 2),
        _postman_previewlanguage: example === undefined ? 'text' : 'json',
      };
    });

  return {
    name: operation.summary,
    request,
    response: responses,
    event: [{ listen: 'test', script: { type: 'text/javascript', exec: testScript(entry) } }],
  };
}

export function buildCollection(): Json {
  const operations = managementOperations();
  const folders = Object.entries(FOLDERS).map(([tag, name]) => ({
    name,
    item: operations.filter((entry) => entry.operation.tags[0] === tag).map(requestItem),
  }));
  const unfiled = operations.filter((entry) => !(entry.operation.tags[0]! in FOLDERS));
  if (unfiled.length > 0) {
    throw new Error(
      `Operations without a Postman folder: ${unfiled.map((e) => e.operation.operationId).join(', ')}`,
    );
  }
  const customer = {
    name: CUSTOMER_FOLDER,
    item: customerOperations().map(requestItem),
  };
  return {
    info: {
      name: 'Fusha API',
      description:
        'Generated from backend/contracts/openapi/v1/management.yaml and customer.yaml by `npm run postman:generate`. Do not edit by hand: change the contract and regenerate. See backend/postman/README.md.',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{accessToken}}', type: 'string' }] },
    item: [...folders, customer],
  };
}

export function buildEnvironment(): Json {
  return {
    name: 'Fusha Local',
    values: ENVIRONMENT_VARIABLES.map((variable) => ({ ...variable, enabled: true })),
    _postman_variable_scope: 'environment',
  };
}

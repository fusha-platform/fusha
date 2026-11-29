import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { ValidationError } from '@nestjs/common';
import { parse } from 'yaml';
import { ErrorCodes } from '../../packages/shared/src/http/error-codes';
import { mapError } from '../../packages/shared/src/http/problem-details.filter';
import { ProblemException } from '../../packages/shared/src/http/problem.exception';
import { resolveRequestId } from '../../packages/shared/src/http/request-id.middleware';
import { toProblem } from '../../packages/shared/src/http/validation';
import { ApplicationError } from '../../packages/shared/src/kernel/application-error';

describe('mapError', () => {
  it('passes ProblemException through', () => {
    const mapped = mapError(new ProblemException(401, ErrorCodes.unauthenticated, 'Auth needed'));
    expect(mapped).toMatchObject({ status: 401, code: 'unauthenticated', detail: 'Auth needed' });
  });

  it('maps ApplicationError categories', () => {
    const business = new ApplicationError({
      code: 'state_conflict',
      category: 'business',
      message: 'm',
    });
    const operational = new ApplicationError({
      code: 'concurrency_retry',
      category: 'operational',
      message: 'm',
      retryable: true,
    });
    expect(mapError(business)).toMatchObject({ status: 409, code: 'state_conflict' });
    expect(mapError(operational)).toMatchObject({ status: 503, retryable: true });
  });

  it('maps framework HTTP exceptions to registered codes without their messages', () => {
    const mapped = mapError(new NotFoundException('Cannot GET /secret/path'));
    expect(mapped).toEqual({ status: 404, code: 'not_found' });
    expect(mapError(new BadRequestException())).toEqual({ status: 400, code: 'malformed_request' });
  });

  it('maps body-parser style errors by status', () => {
    expect(mapError(Object.assign(new Error('too big'), { status: 413 }))).toEqual({
      status: 413,
      code: 'payload_too_large',
    });
  });

  it('hides unknown errors behind internal_error', () => {
    expect(mapError(new Error('database password is hunter2'))).toEqual({
      status: 500,
      code: 'internal_error',
    });
  });
});

describe('toProblem', () => {
  it('reports unknown_field when only non-whitelisted properties are present', () => {
    const errors: ValidationError[] = [
      {
        property: 'role',
        constraints: { whitelistValidation: 'property role should not exist' },
        children: [],
      },
    ];
    const problem = toProblem(errors);
    expect(problem.code).toBe('unknown_field');
    expect(problem.errors).toEqual([{ field: 'role', code: 'unknown_field' }]);
  });

  it('reports validation_failed with nested field paths', () => {
    const errors: ValidationError[] = [
      {
        property: 'address',
        children: [
          {
            property: 'city',
            constraints: { isNotEmpty: 'city should not be empty' },
            children: [],
          },
        ],
      },
    ];
    const problem = toProblem(errors);
    expect(problem.code).toBe('validation_failed');
    expect(problem.errors).toEqual([{ field: 'address.city', code: 'isNotEmpty' }]);
  });
});

describe('resolveRequestId', () => {
  it('keeps a well-formed client id and replaces anything else', () => {
    expect(resolveRequestId('client-request-0001')).toBe('client-request-0001');
    expect(resolveRequestId('bad id with spaces')).not.toBe('bad id with spaces');
    expect(resolveRequestId(undefined)).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('error-code registry', () => {
  it('lists exactly the codes the backend uses', () => {
    const registryPath = join(__dirname, '../../contracts/errors/error-codes.yaml');
    const registry = parse(readFileSync(registryPath, 'utf8')) as {
      codes: Record<string, unknown>;
    };
    expect(Object.keys(registry.codes).sort()).toEqual(Object.values(ErrorCodes).sort());
  });
});

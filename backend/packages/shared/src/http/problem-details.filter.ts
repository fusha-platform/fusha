import { STATUS_CODES } from 'node:http';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApplicationError } from '../kernel/application-error';
import type { ErrorCode } from './error-codes';
import { ErrorCodes } from './error-codes';
import type { ProblemDetails } from './problem-details';
import { PROBLEM_CONTENT_TYPE } from './problem-details';
import { ProblemException } from './problem.exception';
import { REQUEST_ID_HEADER, resolveRequestId } from './request-id.middleware';

const CODE_BY_STATUS: Readonly<Record<number, ErrorCode>> = {
  400: ErrorCodes.malformedRequest,
  401: ErrorCodes.unauthenticated,
  403: ErrorCodes.forbidden,
  404: ErrorCodes.notFound,
  405: ErrorCodes.methodNotAllowed,
  413: ErrorCodes.payloadTooLarge,
  429: ErrorCodes.rateLimited,
};

const STATUS_BY_CATEGORY = {
  request: 400,
  authentication: 401,
  authorization: 403,
  not_found: 404,
  rate_limited: 429,
  business: 409,
  operational: 503,
} as const;

export type MappedProblem = Pick<ProblemDetails, 'status' | 'code'> &
  Partial<Pick<ProblemDetails, 'detail' | 'errors' | 'retryable'>>;

function statusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const { status, statusCode } = error as { status?: unknown; statusCode?: unknown };
  const candidate = status ?? statusCode;
  return typeof candidate === 'number' ? candidate : undefined;
}

/** Maps any thrown value to RFC 9457 Problem Details fields (ADR-0005). Never exposes internals. */
export function mapError(error: unknown): MappedProblem {
  if (error instanceof ProblemException) {
    return {
      status: error.status,
      code: error.code,
      detail: error.detail,
      errors: error.errors,
      retryable: error.retryable,
    };
  }
  if (error instanceof ApplicationError) {
    return {
      status: STATUS_BY_CATEGORY[error.category],
      code: error.code,
      detail: error.message,
      retryable: error.retryable,
    };
  }
  const status = error instanceof HttpException ? error.getStatus() : statusOf(error);
  if (status !== undefined) {
    const code = CODE_BY_STATUS[status];
    if (code !== undefined) return { status, code };
    if (status === 503) return { status, code: ErrorCodes.serviceUnavailable, retryable: true };
  }
  return { status: 500, code: ErrorCodes.internalError };
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  public catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const requestId = resolveRequestId(request.headers[REQUEST_ID_HEADER]);
    const mapped = mapError(exception);

    const context = `requestId=${requestId} method=${request.method} path=${request.path} code=${mapped.code}`;
    if (exception instanceof ProblemException && mapped.status >= 500) {
      // An expected, explicitly raised availability problem: no stack trace needed.
      this.logger.warn(context);
    } else if (mapped.status >= 500) {
      // Unexpected failure: the cause is logged server-side only; the response stays generic.
      this.logger.error(context, exception instanceof Error ? exception.stack : undefined);
    }

    const body: ProblemDetails = {
      type: 'about:blank',
      title: STATUS_CODES[mapped.status] ?? 'Error',
      status: mapped.status,
      code: mapped.code,
      requestId,
      instance: request.path,
      ...(mapped.detail !== undefined ? { detail: mapped.detail } : {}),
      ...(mapped.errors !== undefined ? { errors: mapped.errors } : {}),
      ...(mapped.retryable === true ? { retryable: true } : {}),
    };

    response.setHeader('X-Request-Id', requestId);
    response.status(mapped.status).type(PROBLEM_CONTENT_TYPE).send(JSON.stringify(body));
  }
}

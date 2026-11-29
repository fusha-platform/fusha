import type { INestApplication } from '@nestjs/common';
import { RequestMethod, VersioningType } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import helmet from 'helmet';
import { ErrorCodes } from '../http/error-codes';
import { PROBLEM_CONTENT_TYPE } from '../http/problem-details';
import { REQUEST_ID_HEADER, resolveRequestId } from '../http/request-id.middleware';
import type { Environment } from '../config/environment';
import { corsOrigins } from '../config/environment';
import { ProblemDetails, ProblemFieldError } from '../http/problem-details';
import { createValidationPipe } from '../http/validation';

export const API_PREFIX = 'api';
export const DEFAULT_API_VERSION = '1';

/** HTTP configuration shared by both API entry points and the e2e tests, so tests exercise the real setup. */
export function configureApplication(app: INestApplication, environment: Environment): void {
  app.use(helmet());
  app.enableCors({
    origin: corsOrigins(environment),
    credentials: true,
    exposedHeaders: ['X-Request-Id'],
  });
  // Product API lives under /api/v1; operational probes stay at /health/*.
  app.setGlobalPrefix(API_PREFIX, {
    exclude: [{ path: 'health/{*path}', method: RequestMethod.ALL }],
  });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: DEFAULT_API_VERSION });
  app.useGlobalPipes(createValidationPipe());
  app.enableShutdownHooks();
}

/**
 * Last-resort handler for paths outside the /api prefix, which Nest's own not-found handling
 * does not cover. Must be registered after `app.init()`. Keeps every response a Problem Details.
 */
export function registerFallbackNotFound(app: INestApplication): void {
  app.use((request: Request, response: Response) => {
    const requestId = resolveRequestId(request.headers[REQUEST_ID_HEADER]);
    response.setHeader('X-Request-Id', requestId);
    response
      .status(404)
      .type(PROBLEM_CONTENT_TYPE)
      .send(
        JSON.stringify({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          code: ErrorCodes.notFound,
          requestId,
          instance: request.path,
        }),
      );
  });
}

/** Builds the OpenAPI document from the running application's decorators. */
export function buildOpenApiDocument(app: INestApplication, title = 'Fusha API'): OpenAPIObject {
  const config = new DocumentBuilder().setTitle(title).setVersion('1').addBearerAuth().build();
  return SwaggerModule.createDocument(app, config, {
    extraModels: [ProblemDetails, ProblemFieldError],
  });
}

export function setupSwagger(
  app: INestApplication,
  environment: Environment,
  title?: string,
): void {
  if (!environment.SWAGGER_ENABLED) return;
  SwaggerModule.setup(`${API_PREFIX}/docs`, app, buildOpenApiDocument(app, title));
}

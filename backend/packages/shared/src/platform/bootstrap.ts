import 'reflect-metadata';
import type { Type } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { validateEnvironment } from '../config/environment';
import type { ApiSurface } from './app.setup';
import { configureApplication, registerFallbackNotFound, setupSwagger } from './app.setup';

/**
 * Starts the backend HTTP process (ADR-0006): one NestJS application that serves every API
 * surface through one HTTP pipeline, with one OpenAPI document per surface.
 */
export async function bootstrapHttpApi(
  rootModule: Type<unknown>,
  surfaces: readonly ApiSurface[],
): Promise<void> {
  // ConfigModule validates the environment during module initialization (fail fast).
  const app = await NestFactory.create(rootModule);
  const environment = validateEnvironment(process.env);

  configureApplication(app, environment);
  setupSwagger(app, environment, surfaces);
  await app.init();
  registerFallbackNotFound(app);
  await app.listen(environment.PORT);
  Logger.log(`Fusha backend listening on port ${environment.PORT}`, 'Bootstrap');
}

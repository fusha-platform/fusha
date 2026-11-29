import 'reflect-metadata';
import type { Type } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { validateEnvironment } from '../config/environment';
import { configureApplication, registerFallbackNotFound, setupSwagger } from './app.setup';

/**
 * Starts one HTTP API process of the modular monolith. Both API applications (customer_api and
 * management_api) use this, so they share one HTTP pipeline and differ only in the root module
 * that decides which presentation modules are mounted.
 */
export async function bootstrapHttpApi(rootModule: Type<unknown>, name: string): Promise<void> {
  // ConfigModule validates the environment during module initialization (fail fast).
  const app = await NestFactory.create(rootModule);
  const environment = validateEnvironment(process.env);

  configureApplication(app, environment);
  setupSwagger(app, environment, name);
  await app.init();
  registerFallbackNotFound(app);
  await app.listen(environment.PORT);
  Logger.log(`${name} listening on port ${environment.PORT}`, 'Bootstrap');
}

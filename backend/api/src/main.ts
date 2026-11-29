import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApplication, registerFallbackNotFound, setupSwagger } from './app.setup';
import { validateEnvironment } from './config/environment';

async function bootstrap(): Promise<void> {
  // ConfigModule validates the environment during module initialization (fail fast).
  const app = await NestFactory.create(AppModule);
  const environment = validateEnvironment(process.env);

  configureApplication(app, environment);
  setupSwagger(app, environment);
  await app.init();
  registerFallbackNotFound(app);
  await app.listen(environment.PORT);
  Logger.log(`Fusha API listening on port ${environment.PORT}`, 'Bootstrap');
}

void bootstrap();

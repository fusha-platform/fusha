import type { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { validateEnvironment } from './config/environment';
import { HealthModule } from './health/health.module';
import { AuthenticationGuard } from './shared/auth/authentication.guard';
import { ProblemDetailsFilter } from './shared/http/problem-details.filter';
import { RequestIdMiddleware } from './shared/http/request-id.middleware';
import { PersistenceModule } from './shared/persistence/persistence.module';

/**
 * Root module of the modular monolith.
 *
 * Business modules (identity, providers, catalog, ...) are added under src/modules only when
 * their gates are approved (docs/backend/OPEN_DECISIONS.md BMS-R05..R07).
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnvironment }),
    PersistenceModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class AppModule implements NestModule {
  public configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*path');
  }
}

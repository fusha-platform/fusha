import type { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { validateEnvironment } from '../config/environment';
import { HealthModule } from '../health/health.module';
import { AuthenticationGuard } from '../auth/authentication.guard';
import { ProblemDetailsFilter } from '../http/problem-details.filter';
import { RequestIdMiddleware } from '../http/request-id.middleware';
import { PersistenceModule } from '../persistence/persistence.module';
import { EmailModule } from '../email/email.module';
import { OutboxModule } from '../outbox/outbox.module';

/**
 * HTTP platform shared by both API applications of the modular monolith (customer_api and
 * management_api): validated configuration, persistence, the transactional outbox and its
 * in-process dispatcher, SMTP email delivery, health probes, the global fail-closed
 * authentication guard, Problem Details errors and request correlation.
 *
 * Each API application imports this module once from its own root module. Business modules
 * (identity, providers, catalog, ...) live in packages/modules and are added only when their
 * gates are approved (docs/backend/OPEN_DECISIONS.md BMS-R05..R07).
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnvironment }),
    PersistenceModule,
    OutboxModule,
    EmailModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class PlatformModule implements NestModule {
  public configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*path');
  }
}

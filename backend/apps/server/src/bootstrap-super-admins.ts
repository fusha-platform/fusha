import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { PlatformAdministrationService } from '../../../packages/modules/identity';
import { ServerModule } from './server.module';

/**
 * One-time Super Admin bootstrap (AUTH-06, register §7). Not an API route: it needs shell access
 * to a server instance and its database credentials.
 *
 *   npm run identity:bootstrap-super-admins -- first@example.com second@example.com
 *
 * Both accounts must already exist (signed up), be Active and have verified emails. It creates two
 * Super Admins so that every later role change can be approved by a second person, and refuses
 * to run once any Super Admin exists. Each grant is audited with the system actor.
 */
async function main(): Promise<void> {
  const emails = process.argv.slice(2);
  const app = await NestFactory.createApplicationContext(ServerModule, { logger: ['error'] });
  try {
    const ids = await app.get(PlatformAdministrationService).bootstrapSuperAdmins(emails);
    Logger.log(`Super Admins created: ${ids.join(', ')}`, 'Bootstrap');
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  Logger.error(error instanceof Error ? error.message : 'Bootstrap failed', 'Bootstrap');
  process.exitCode = 1;
});

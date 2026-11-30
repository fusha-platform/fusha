import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ServerModule } from '../../apps/server/src/server.module';
import type { GoogleIdentity } from '../../packages/modules/identity';
import { GoogleIdTokenVerifier } from '../../packages/modules/identity';
import { validateEnvironment } from '../../packages/shared/src/config/environment';
import type { EmailMessage } from '../../packages/shared/src/email/email-sender';
import { EmailSender } from '../../packages/shared/src/email/email-sender';
import { OutboxDispatcher } from '../../packages/shared/src/outbox/outbox.dispatcher';
import { PrismaService } from '../../packages/shared/src/persistence/prisma.service';
import {
  configureApplication,
  registerFallbackNotFound,
} from '../../packages/shared/src/platform/app.setup';

/**
 * The real backend process against the PostgreSQL at DATABASE_URL (migrated with
 * `prisma migrate deploy`). Only the external edges are faked: Google's token verification and
 * SMTP delivery. Tests truncate the identity and outbox tables, so DATABASE_URL must point at a
 * disposable database.
 */
export interface AuthTestApp {
  app: INestApplication;
  prisma: PrismaService;
  dispatcher: OutboxDispatcher;
  sent: EmailMessage[];
  googleTokens: Map<string, GoogleIdentity>;
  /** Delivers queued outbox email and returns the token from the newest message to `to`. */
  deliverAndTakeToken(to: string): Promise<string>;
  close(): Promise<void>;
}

export async function createAuthTestApp(): Promise<AuthTestApp> {
  const sent: EmailMessage[] = [];
  const googleTokens = new Map<string, GoogleIdentity>();
  const moduleRef = await Test.createTestingModule({ imports: [ServerModule] })
    .overrideProvider(GoogleIdTokenVerifier)
    .useValue({ verify: async (token: string) => googleTokens.get(token) })
    .overrideProvider(EmailSender)
    .useValue({ send: async (message: EmailMessage) => void sent.push(message) })
    .compile();
  const app = moduleRef.createNestApplication();
  configureApplication(app, validateEnvironment(process.env));
  await app.init();
  registerFallbackNotFound(app);

  const prisma = app.get(PrismaService);
  const dispatcher = app.get(OutboxDispatcher);
  return {
    app,
    prisma,
    dispatcher,
    sent,
    googleTokens,
    async deliverAndTakeToken(to: string): Promise<string> {
      await dispatcher.dispatchBatch();
      const message = sent.filter((m) => m.to === to).at(-1);
      const token = /token=([A-Za-z0-9_-]+)/.exec(message?.text ?? '')?.[1];
      if (!token) throw new Error(`no token email for ${to}`);
      return decodeURIComponent(token);
    },
    close: () => app.close(),
  };
}

export async function resetIdentityTables(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE users, outbox_events CASCADE');
}

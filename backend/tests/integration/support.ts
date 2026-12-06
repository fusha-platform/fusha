import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ServerModule } from '../../apps/server/src/server.module';
import type { AppleIdentity, GoogleIdentity } from '../../packages/modules/identity';
import { AppleIdTokenVerifier, GoogleIdTokenVerifier } from '../../packages/modules/identity';
import { base32Decode, timeStep, totpCode } from '../../packages/modules/identity/domain/totp';
import { validateEnvironment } from '../../packages/shared/src/config/environment';
import type { EmailMessage } from '../../packages/shared/src/email/email-sender';
import { EmailSender } from '../../packages/shared/src/email/email-sender';
import { OutboxDispatcher } from '../../packages/shared/src/outbox/outbox.dispatcher';
import { PrismaService } from '../../packages/shared/src/persistence/prisma.service';
import {
  configureApplication,
  registerFallbackNotFound,
} from '../../packages/shared/src/platform/app.setup';
import { assertTestDatabase } from './test-database';

/**
 * The real backend process against the dedicated test database (TEST_DATABASE_URL, migrated by
 * global-setup.ts and set as DATABASE_URL by setup-database.ts). Only the external edges are faked: Google's token
 * verification and SMTP delivery. Tests truncate the identity and outbox tables.
 */
export interface AuthTestApp {
  app: INestApplication;
  prisma: PrismaService;
  dispatcher: OutboxDispatcher;
  sent: EmailMessage[];
  googleTokens: Map<string, GoogleIdentity>;
  appleTokens: Map<string, AppleIdentity & { nonce?: string }>;
  /** Matched by link, not recency alone: one dispatch batch may send its emails in any order. */
  deliverAndTakeToken(to: string, link: 'verify-email' | 'reset-password'): Promise<string>;
  close(): Promise<void>;
}

export async function createAuthTestApp(): Promise<AuthTestApp> {
  const sent: EmailMessage[] = [];
  const googleTokens = new Map<string, GoogleIdentity>();
  const appleTokens = new Map<string, AppleIdentity & { nonce?: string }>();
  const moduleRef = await Test.createTestingModule({ imports: [ServerModule] })
    .overrideProvider(GoogleIdTokenVerifier)
    .useValue({ verify: async (token: string) => googleTokens.get(token) })
    .overrideProvider(AppleIdTokenVerifier)
    .useValue({
      verify: async (token: string, nonce?: string) => {
        const { nonce: embedded, ...identity } = appleTokens.get(token) ?? {};
        if (!appleTokens.has(token) || (nonce !== undefined && embedded !== nonce))
          return undefined;
        return identity as AppleIdentity;
      },
    })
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
    appleTokens,
    async deliverAndTakeToken(to, link) {
      await dispatcher.dispatchBatch();
      const pattern = new RegExp(`/${link}\\?token=([A-Za-z0-9_-]+)`);
      const message = sent.filter((m) => m.to === to && pattern.test(m.text)).at(-1);
      const token = pattern.exec(message?.text ?? '')?.[1];
      if (!token) throw new Error(`no ${link} email for ${to}`);
      return decodeURIComponent(token);
    },
    close: () => app.close(),
  };
}

export const RESET_TABLES = [
  'users',
  'outbox_events',
  'organizations',
  'platform_role_requests',
  'audit_records',
  'rate_limit_counters',
];

export async function resetIdentityTables(prisma: PrismaService): Promise<void> {
  await assertTestDatabase(prisma);
  // audit_records rejects UPDATE and DELETE but not TRUNCATE, which tests use to start clean.
  await prisma.$executeRawUnsafe(`TRUNCATE ${RESET_TABLES.join(', ')} CASCADE`);
}

export const TEST_PASSWORD = 'correct horse battery staple';

/** Signs up through the API, then marks the email verified (the verification flow is tested elsewhere). */
export async function createAccount(
  t: AuthTestApp,
  email: string,
  options: { verified?: boolean } = {},
): Promise<string> {
  await request(t.app.getHttpServer())
    .post('/api/v1/management/auth/sign-up')
    .send({ email, password: TEST_PASSWORD, displayName: email.split('@')[0] })
    .expect(202);
  const user = await t.prisma.user.update({
    where: { email },
    data: options.verified === false ? {} : { emailVerifiedAt: new Date() },
  });
  return user.id;
}

/** A fresh Management access token for the account. */
export async function signIn(t: AuthTestApp, email: string): Promise<string> {
  const response = await request(t.app.getHttpServer())
    .post('/api/v1/management/auth/sign-in')
    .set('Origin', 'http://localhost:8080')
    .set('X-CSRF-Protection', '1')
    .send({ email, password: TEST_PASSWORD })
    .expect(200);
  return (response.body as { accessToken: string }).accessToken;
}

const totpSecrets = new Map<string, Buffer>();

/** The current TOTP code of an account enrolled through `enrollTotp` or `signInWithMfa`. */
export function currentTotp(email: string, offsetSteps = 0): string {
  const secret = totpSecrets.get(email);
  if (!secret) throw new Error(`no TOTP secret for ${email}`);
  return totpCode(secret, timeStep(Date.now() / 1000) + offsetSteps);
}

/** Enrolls an authenticator through the API with a signed-in session; returns the recovery codes. */
export async function enrollTotp(
  t: AuthTestApp,
  email: string,
  accessToken: string,
): Promise<string[]> {
  const server = t.app.getHttpServer();
  const started = await request(server)
    .post('/api/v1/management/me/mfa/totp/enrollment')
    .set('Authorization', `Bearer ${accessToken}`)
    .expect(201);
  totpSecrets.set(email, base32Decode((started.body as { secret: string }).secret));
  const confirmed = await request(server)
    .post('/api/v1/management/me/mfa/totp/enrollment/confirm')
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ code: currentTotp(email) })
    .expect(200);
  return (confirmed.body as { recoveryCodes: string[] }).recoveryCodes;
}

/**
 * A Management access token whose session completed MFA (needed for platform administration).
 * Enrolls the account first when needed. Test-only shortcut: clears the replay marker so one
 * account can sign in several times within one 30-second step; replay itself is tested in mfa.spec.ts.
 */
export async function signInWithMfa(t: AuthTestApp, email: string): Promise<string> {
  const server = t.app.getHttpServer();
  const user = await t.prisma.user.findUniqueOrThrow({ where: { email } });
  const factor = await t.prisma.mfaTotpFactor.findFirst({
    where: { userId: user.id, status: 'Active' },
  });
  if (!factor || !totpSecrets.has(email)) await enrollTotp(t, email, await signIn(t, email));
  await t.prisma.mfaTotpFactor.update({ where: { userId: user.id }, data: { lastUsedStep: null } });
  const first = await request(server)
    .post('/api/v1/management/auth/sign-in')
    .set('Origin', 'http://localhost:8080')
    .set('X-CSRF-Protection', '1')
    .send({ email, password: TEST_PASSWORD })
    .expect(202);
  const verified = await request(server)
    .post('/api/v1/management/auth/mfa/verify')
    .set('Origin', 'http://localhost:8080')
    .set('X-CSRF-Protection', '1')
    .send({
      challengeToken: (first.body as { challengeToken: string }).challengeToken,
      code: currentTotp(email),
    })
    .expect(200);
  return (verified.body as { accessToken: string }).accessToken;
}

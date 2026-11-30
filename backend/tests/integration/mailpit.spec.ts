import { randomUUID } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import type { Environment } from '../../packages/shared/src/config/environment';
import { validateEnvironment } from '../../packages/shared/src/config/environment';
import { EmailSender } from '../../packages/shared/src/email/email-sender';

/**
 * Real SMTP delivery to Mailpit (docker/compose.yaml, or the CI service) at SMTP_URL. The Mailpit
 * HTTP API is at MAILPIT_API_URL (default http://localhost:8025).
 */
describe('SMTP email delivery to Mailpit (integration)', () => {
  const environment = validateEnvironment(process.env);
  const config = { get: (key: keyof Environment) => environment[key] } as unknown as ConfigService<
    Environment,
    true
  >;
  const sender = new EmailSender(config);
  const api = process.env.MAILPIT_API_URL ?? 'http://localhost:8025';

  afterAll(() => sender.onModuleDestroy());

  it('delivers a message with the outbox event id as Message-ID', async () => {
    const id = randomUUID();
    const to = `${id}@example.com`;
    await sender.send({ to, subject: 'تأكيد بريدك الإلكتروني', text: 'body', messageId: id });

    const search = await fetch(`${api}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
    const result = (await search.json()) as {
      messages: { MessageID: string; Subject: string }[];
    };
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]).toMatchObject({
      MessageID: `${id}@fusha`,
      Subject: 'تأكيد بريدك الإلكتروني',
    });
  });
});

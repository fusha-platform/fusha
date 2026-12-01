import type { OnModuleInit } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../../shared/src/config/environment';
import { EmailSender } from '../../../shared/src/email/email-sender';
import type { OutboxEventEnvelope } from '../../../shared/src/outbox/outbox.dispatcher';
import { OutboxDispatcher } from '../../../shared/src/outbox/outbox.dispatcher';
import { ProviderEmailEvents } from '../application/provider-email-events';

type Message = { subject: string; text: string };

const DECISION_TEXT: Record<string, { ar: string; en: string }> = {
  Approved: {
    ar: 'تمت الموافقة على طلبك. يمكنك الآن إدارة مؤسستك من لوحة مزوّدي الخدمة.',
    en: 'Your application was approved. You can now manage your organization from the Provider Dashboard.',
  },
  Rejected: {
    ar: 'لم تتم الموافقة على طلبك. يمكنك تقديم طلب جديد لاحقًا.',
    en: 'Your application was not approved. You may submit a new application later.',
  },
  ChangesRequested: {
    ar: 'يحتاج طلبك إلى بعض التعديلات قبل المراجعة. عدّله ثم أعد تقديمه.',
    en: 'Your application needs changes before review. Edit it and submit it again.',
  },
};

/**
 * Provider emails from outbox events. The applicant's language is not stored yet, so each email
 * carries Arabic first, then English (the two supported locales). No emoji, no secrets.
 */
@Injectable()
export class ProviderEmailHandler implements OnModuleInit {
  private readonly webUrl: string;

  public constructor(
    config: ConfigService<Environment, true>,
    private readonly dispatcher: OutboxDispatcher,
    private readonly email: EmailSender,
  ) {
    this.webUrl = config.get('MANAGEMENT_WEB_URL', { infer: true }).replace(/\/+$/, '');
  }

  public onModuleInit(): void {
    for (const type of Object.values(ProviderEmailEvents)) {
      this.dispatcher.register(type, { secretKeys: [], handle: (event) => this.send(event) });
    }
  }

  public render(type: string, payload: Record<string, unknown>): Message {
    const name = String(payload.organizationName ?? '');
    if (type === ProviderEmailEvents.applicationDecided) {
      const text = DECISION_TEXT[String(payload.decision)];
      if (!text) throw new Error('unknown decision');
      const notes = typeof payload.notes === 'string' ? `\n\n${payload.notes}` : '';
      return {
        subject: `فُسحة: طلب ${name} | Fusha: application for ${name}`,
        text: `${text.ar}\n\n${text.en}${notes}\n\n${this.webUrl}`,
      };
    }
    if (type === ProviderEmailEvents.membershipInvited) {
      return {
        subject: `فُسحة: دعوة للانضمام إلى ${name} | Fusha: invitation to join ${name}`,
        text: `دُعيت للانضمام إلى ${name} في فُسحة. سجِّل الدخول إلى لوحة مزوّدي الخدمة لقبول الدعوة أو رفضها.\n\nYou were invited to join ${name} on Fusha. Sign in to the Provider Dashboard to accept or decline.\n\n${this.webUrl}`,
      };
    }
    throw new Error(`no email template for ${type}`);
  }

  private async send(event: OutboxEventEnvelope): Promise<void> {
    const to = event.payload.to;
    if (typeof to !== 'string') throw new Error('payload without recipient');
    await this.email.send({ to, messageId: event.id, ...this.render(event.type, event.payload) });
  }
}

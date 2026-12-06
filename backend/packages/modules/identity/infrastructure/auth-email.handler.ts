import type { OnModuleInit } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../../shared/src/config/environment';
import { EmailSender } from '../../../shared/src/email/email-sender';
import type { OutboxEventEnvelope } from '../../../shared/src/outbox/outbox.dispatcher';
import { OutboxDispatcher } from '../../../shared/src/outbox/outbox.dispatcher';
import type { EmailLocale, EmailSurface } from '../application/ports';
import { IdentityEmailEvents } from '../application/ports';

type Template = (link: string) => { subject: string; text: string };

/** Authentication email texts. Arabic and English are the supported locales; no emoji. */
const TEMPLATES: Record<string, Record<EmailLocale, Template>> = {
  [IdentityEmailEvents.verifyEmail]: {
    en: (link) => ({
      subject: 'Confirm your Fusha email address',
      text: `Welcome to Fusha.\n\nConfirm your email address by opening this link:\n${link}\n\nThe link can be used once and expires soon. If you did not create a Fusha account, ignore this email.`,
    }),
    ar: (link) => ({
      subject: 'تأكيد بريدك الإلكتروني في فُسحة',
      text: `أهلًا بك في فُسحة.\n\nأكِّد بريدك الإلكتروني بفتح هذا الرابط:\n${link}\n\nيُستخدم الرابط مرة واحدة وتنتهي صلاحيته قريبًا. إن لم تُنشئ حسابًا في فُسحة فتجاهل هذه الرسالة.`,
    }),
  },
  [IdentityEmailEvents.resetPassword]: {
    en: (link) => ({
      subject: 'Reset your Fusha password',
      text: `Someone asked to reset the password of your Fusha account.\n\nChoose a new password by opening this link:\n${link}\n\nThe link can be used once and expires soon. Resetting the password signs you out everywhere. If you did not ask for this, ignore this email; your password stays the same.`,
    }),
    ar: (link) => ({
      subject: 'إعادة تعيين كلمة المرور في فُسحة',
      text: `طُلبت إعادة تعيين كلمة مرور حسابك في فُسحة.\n\nاختر كلمة مرور جديدة بفتح هذا الرابط:\n${link}\n\nيُستخدم الرابط مرة واحدة وتنتهي صلاحيته قريبًا. تؤدي إعادة التعيين إلى تسجيل خروجك من جميع الأجهزة. إن لم تطلب ذلك فتجاهل هذه الرسالة، وستبقى كلمة مرورك كما هي.`,
    }),
  },
  [IdentityEmailEvents.signUpExistingAccount]: {
    en: (link) => ({
      subject: 'You already have a Fusha account',
      text: `Someone tried to create a Fusha account with this email address, but an account already exists.\n\nIf it was you, sign in with your existing method. If you forgot your password, reset it here:\n${link}\n\nIf it was not you, ignore this email.`,
    }),
    ar: (link) => ({
      subject: 'لديك حساب في فُسحة بالفعل',
      text: `جرت محاولة لإنشاء حساب في فُسحة بهذا البريد الإلكتروني، لكن الحساب موجود بالفعل.\n\nإن كنت أنت، فسجِّل الدخول بطريقتك المعتادة. وإن نسيت كلمة المرور فيمكنك إعادة تعيينها من هنا:\n${link}\n\nإن لم تكن أنت فتجاهل هذه الرسالة.`,
    }),
  },
};

const PATHS: Record<string, string> = {
  [IdentityEmailEvents.verifyEmail]: '/verify-email',
  [IdentityEmailEvents.resetPassword]: '/reset-password',
  [IdentityEmailEvents.signUpExistingAccount]: '/forgot-password',
};

/** Builds and sends authentication emails from outbox events. The token is scrubbed after delivery. */
@Injectable()
export class AuthEmailHandler implements OnModuleInit {
  private readonly links: Record<EmailSurface, string>;

  public constructor(
    config: ConfigService<Environment, true>,
    private readonly dispatcher: OutboxDispatcher,
    private readonly email: EmailSender,
  ) {
    const base = (name: 'MANAGEMENT_WEB_URL' | 'CUSTOMER_APP_LINK_URL'): string =>
      config.get(name, { infer: true }).replace(/\/+$/, '');
    this.links = {
      management: base('MANAGEMENT_WEB_URL'),
      customer: base('CUSTOMER_APP_LINK_URL'),
    };
  }

  public onModuleInit(): void {
    for (const type of Object.values(IdentityEmailEvents)) {
      this.dispatcher.register(type, {
        secretKeys: ['token'],
        handle: (event) => this.send(event),
      });
    }
  }

  public render(
    type: string,
    locale: EmailLocale,
    token?: string,
    surface: EmailSurface = 'management',
  ): { subject: string; text: string } {
    const template = TEMPLATES[type]?.[locale];
    if (!template) throw new Error(`no email template for ${type}`);
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    return template(`${this.links[surface]}${PATHS[type]}${query}`);
  }

  private async send(event: OutboxEventEnvelope): Promise<void> {
    const { to, locale, token, surface } = event.payload;
    if (typeof to !== 'string') throw new Error('payload without recipient');
    const message = this.render(
      event.type,
      locale === 'ar' ? 'ar' : 'en',
      typeof token === 'string' ? token : undefined,
      surface === 'customer' ? 'customer' : 'management',
    );
    await this.email.send({ to, messageId: event.id, ...message });
  }
}

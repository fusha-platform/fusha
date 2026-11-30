import type { OnModuleDestroy } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';
import { createTransport } from 'nodemailer';
import type { Environment } from '../config/environment';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  /** Stable id (the outbox event id) so a redelivered message can be recognised downstream. */
  messageId: string;
}

/** SMTP delivery. Mailpit locally (docker/compose.yaml); production uses any SMTP relay (P0-OD-16). */
@Injectable()
export class EmailSender implements OnModuleDestroy {
  private readonly transport: Transporter;
  private readonly from: string;

  public constructor(config: ConfigService<Environment, true>) {
    this.transport = createTransport(config.get('SMTP_URL', { infer: true }));
    this.from = config.get('EMAIL_FROM', { infer: true });
  }

  public async send(message: EmailMessage): Promise<void> {
    await this.transport.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      messageId: `<${message.messageId}@fusha>`,
    });
  }

  public onModuleDestroy(): void {
    this.transport.close();
  }
}

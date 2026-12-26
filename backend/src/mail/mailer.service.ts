import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { Environment } from '../config/environment';

/** Longer than a slow DNS lookup, which can take 10 seconds. */
const TIMEOUT_MS = 30_000;

export interface Email {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class MailerService implements OnModuleDestroy {
  private readonly transport;
  private readonly from: string;

  constructor(config: ConfigService<Environment, true>) {
    this.from = config.get('MAIL_FROM', { infer: true });
    this.transport = createTransport({
      url: config.get('SMTP_URL', { infer: true }),
      connectionTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    });
  }

  async send(email: Email): Promise<void> {
    await this.transport.sendMail({ from: this.from, ...email });
  }

  onModuleDestroy(): void {
    this.transport.close();
  }
}

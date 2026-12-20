import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Sends e-mail through the SMTP server in .env (SMTP_HOST, SMTP_PORT,
 * SMTP_USER, SMTP_PASSWORD, SMTP_FROM). Without one, for example on a
 * developer machine, the message is written to the server log instead.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST')?.trim();
    const user = config.get<string>('SMTP_USER')?.trim();
    const pass = config.get<string>('SMTP_PASSWORD');
    const port = Number(config.get<string>('SMTP_PORT') ?? 587);
    this.from = config.get<string>('SMTP_FROM')?.trim() || user || 'UniServe <no-reply@localhost>';

    const configured =
      !!host && host !== 'smtp.example.com' && !!user && !!pass && pass !== 'change-me';
    this.transporter = configured
      ? createTransport({ host, port, secure: port === 465, auth: { user, pass } })
      : null;

    if (!configured) {
      this.logger.warn(
        'SMTP is not configured: e-mails will be written to this log instead of sent.',
      );
    }
  }

  get isConfigured(): boolean {
    return this.transporter !== null;
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.log(
        `[e-mail not sent: no SMTP] To: ${message.to} | ${message.subject}\n${message.text}`,
      );
      return;
    }
    await this.transporter.sendMail({ from: this.from, ...message });
    this.logger.log(`E-mail sent to ${message.to}: ${message.subject}`);
  }
}

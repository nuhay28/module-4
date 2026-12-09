import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    const port = Number(this.config.get<string>('SMTP_PORT') ?? 587);
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');
    this.transporter = host
      ? nodemailer.createTransport({
          host,
          port,
          secure: port === 465,
          auth: user && pass ? { user, pass } : undefined,
        })
      : null;
    if (!this.transporter) this.logger.warn('SMTP not configured: emails will be skipped');
  }

  async sendWelcomeEmail(to: string, name: string): Promise<boolean> {
    if (!this.transporter) return false;
    try {
      await this.transporter.sendMail({
        from: this.config.get<string>('SMTP_USER') ?? 'no-reply@taskmanager.local',
        to,
        subject: 'Welcome to Task Manager',
        text: `Hi ${name}, welcome to Task Manager!`,
        html: `<p>Hi ${escapeHtml(name)}, welcome to Task Manager!</p>`,
      });
      return true;
    } catch (err) {
      // provider messages stay in the server log, never reach clients
      this.logger.error(`Welcome email failed: ${err instanceof Error ? err.message : 'unknown error'}`);
      return false;
    }
  }
}

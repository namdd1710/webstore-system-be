import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface MailContent {
  subject: string;
  text: string;
}

export interface RequestMailNotification {
  fallbackMessage: string;
  admin: MailContent;
  customer?: MailContent & { email: string };
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendRequestNotification(notification: RequestMailNotification): Promise<void> {
    const apiKey = this.config.get<string>('RESEND_API_KEY')?.trim();
    const from = this.config.get<string>('MAIL_FROM')?.trim();
    const mailTo = this.config.get<string>('MAIL_TO')?.trim();

    if (!apiKey || !from || !mailTo) {
      this.logger.log(notification.fallbackMessage);
      return;
    }

    const messages = [{ to: mailTo, ...notification.admin }];
    const customerEmail = notification.customer?.email.trim();
    if (customerEmail) {
      messages.push({ to: customerEmail, ...notification.customer! });
    }

    await Promise.all(
      messages.map(async ({ to, subject, text }) => {
        try {
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ from, to, subject, text }),
          });
          if (!response.ok) this.logger.error(`Resend returned HTTP ${response.status}`);
        } catch (error) {
          this.logger.error(
            'Failed to send request notification with Resend',
            error instanceof Error ? error.stack : undefined,
          );
        }
      }),
    );
  }
}

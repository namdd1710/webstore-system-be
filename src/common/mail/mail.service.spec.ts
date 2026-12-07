import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MailService } from './mail.service';

describe('MailService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('logs the existing fallback and does not send when mail config is incomplete', async () => {
    const config = {
      get: vi.fn((key: string) => (key === 'MAIL_TO' ? undefined : 'configured')),
    } as unknown as ConfigService;
    const mailer = new MailService(config);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    const fallbackMessage =
      '[email stub] New order request REQ-20261207-0001: notify admin and customer';
    await mailer.sendRequestNotification({
      fallbackMessage,
      admin: { subject: 'New order request', text: 'Order details' },
      customer: {
        email: 'customer@example.com',
        subject: 'We received your request',
        text: 'Confirmation',
      },
    });

    expect(log).toHaveBeenCalledWith(fallbackMessage);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

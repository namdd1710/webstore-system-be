import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  CreateContactRequestDto,
  UpdateContactRequestDto,
} from '../../../contact-requests/presentation/http/dto/contact-request.dto';
import { UpdateSettingsDto } from '../../../settings/presentation/http/dto/setting.dto';
import {
  CreateOrderRequestDto,
  ListOrderRequestsDto,
  UpdateOrderRequestDto,
} from './dto/order-request.dto';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });
const customer = { name: ' Customer ', email: 'CUSTOMER@example.com', phone: '0901234567' };

describe('request input validation', () => {
  it('accepts a missing reCAPTCHA token, normalizes the customer, and rejects server fields', async () => {
    await expect(
      pipe.transform({ customer }, { type: 'body', metatype: CreateOrderRequestDto }),
    ).resolves.toMatchObject({
      customer: { ...customer, name: 'Customer', email: 'customer@example.com' },
    });
    for (const input of [
      {},
      { customer: [] },
      { customer: { ...customer, phone: '' } },
      { customer, status: 'converted' },
      { customer, themeName: 'Forged' },
      { customer, themeId: 'invalid' },
    ]) {
      await expect(
        pipe.transform(input, { type: 'body', metatype: CreateOrderRequestDto }),
      ).rejects.toThrow();
    }
  });

  it('validates admin status, timestamp, and pagination fields', async () => {
    await expect(
      pipe.transform({ status: 'contacted' }, { type: 'body', metatype: UpdateOrderRequestDto }),
    ).resolves.toMatchObject({ status: 'contacted' });
    for (const input of [
      { status: null },
      { status: 'paid' },
      { contactedAt: new Date().toISOString() },
    ]) {
      await expect(
        pipe.transform(input, { type: 'body', metatype: UpdateOrderRequestDto }),
      ).rejects.toThrow();
    }
    await expect(
      pipe.transform(
        { page: '1', limit: '100' },
        { type: 'query', metatype: ListOrderRequestsDto },
      ),
    ).resolves.toMatchObject({ page: 1, limit: 100 });
    await expect(
      pipe.transform({ limit: '101' }, { type: 'query', metatype: ListOrderRequestsDto }),
    ).rejects.toThrow();
  });

  it.each([
    ['slug alone', { themeSlug: ' THEME ' }],
    ['ID and slug', { themeId: '507f1f77bcf86cd799439012', themeSlug: 'theme' }],
    ['slug with a null ID', { themeId: null, themeSlug: 'theme' }],
  ])('accepts and normalizes an order theme reference by %s', async (_label, reference) => {
    await expect(
      pipe.transform({ customer, ...reference }, { type: 'body', metatype: CreateOrderRequestDto }),
    ).resolves.toMatchObject({ ...reference, themeSlug: 'theme' });
  });

  it.each([null, '', '   ', 123, [], {}, { $ne: null }, 'bad_slug', 'a'.repeat(161)])(
    'rejects an invalid theme slug: %j',
    async (themeSlug) => {
      await expect(
        pipe.transform({ customer, themeSlug }, { type: 'body', metatype: CreateOrderRequestDto }),
      ).rejects.toThrow();
    },
  );

  it('accepts contact submissions without a token and validates contact states', async () => {
    const contact = { name: 'A', email: 'a@example.com', message: 'Please contact me' };
    await expect(
      pipe.transform(contact, { type: 'body', metatype: CreateContactRequestDto }),
    ).resolves.toMatchObject(contact);
    await expect(
      pipe.transform({ status: 'converted' }, { type: 'body', metatype: UpdateContactRequestDto }),
    ).rejects.toThrow();
  });

  it('accepts setting batches and rejects an empty batch or injected document fields', async () => {
    const input = { settings: [{ key: 'siteName', value: 'My site', group: 'public' }] };
    await expect(
      pipe.transform(input, { type: 'body', metatype: UpdateSettingsDto }),
    ).resolves.toMatchObject(input);
    for (const invalid of [
      { settings: [] },
      { settings: [{ key: 'siteName', value: 'Site', group: 'public', updatedBy: 'attacker' }] },
      { settings: [{ key: '$set', value: 'Site', group: 'public' }] },
    ]) {
      await expect(
        pipe.transform(invalid, { type: 'body', metatype: UpdateSettingsDto }),
      ).rejects.toThrow();
    }
  });
});

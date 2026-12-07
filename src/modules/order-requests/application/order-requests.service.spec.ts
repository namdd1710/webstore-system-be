import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { MailService } from '../../../common/mail/mail.service';
import type { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { OrderRequestRecord } from '../domain/order-request';
import type { OrderRequestRepository } from './order-request.repository';
import { OrderRequestsService } from './order-requests.service';

const themeSnapshot = {
  themeId: '507f1f77bcf86cd799439012',
  themeName: 'Theme',
  themeSlug: 'theme',
};

function setup() {
  const before = {
    _id: '507f1f77bcf86cd799439011',
    code: 'REQ-20261207-0001',
    customer: { name: 'A', email: 'a@example.com', phone: '123' },
    themeId: null,
    themeName: '',
    themeSlug: '',
    budget: null,
    timeline: '',
    message: '',
    status: 'contacted',
    adminNote: '',
    assignedToId: null,
    contactedAt: new Date('2026-12-07T10:00:00.000Z'),
    quotedAt: null,
    convertedAt: null,
    rejectedAt: null,
    source: 'theme_detail',
    ipAddress: '127.0.0.1',
    userAgent: 'test',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as OrderRequestRecord;
  const after = { ...before, status: 'quoted', quotedAt: new Date() } as OrderRequestRecord;
  const requests = {
    findById: vi.fn(async () => before),
    update: vi.fn(async () => after as OrderRequestRecord | null),
    findPublishedThemeSnapshot: vi.fn<OrderRequestRepository['findPublishedThemeSnapshot']>(
      async () => ({ ...themeSnapshot }),
    ),
    create: vi.fn(async (input) => ({ ...before, ...input })),
    delete: vi.fn(async () => true),
  };
  const audit = { log: vi.fn(async () => undefined) };
  const mail = { sendRequestNotification: vi.fn(async () => undefined) };
  const service = new OrderRequestsService(
    requests as unknown as OrderRequestRepository,
    audit as unknown as AuditLogRepository,
    mail as unknown as MailService,
  );
  return { service, requests, audit, mail, before, after };
}

describe('order request status changes', () => {
  it('sets the status timestamp and writes an audit entry', async () => {
    const { service, requests, audit, before, after } = setup();
    await service.update(before._id, { status: 'quoted' }, 'admin-id', { ipAddress: '10.0.0.1' });
    expect(requests.update).toHaveBeenCalledWith(
      before._id,
      expect.objectContaining({ status: 'quoted', quotedAt: expect.any(Date) }),
      'contacted',
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'admin-id',
        action: 'order_request.status_change',
        resource: 'order_request',
        resourceId: before._id,
        ipAddress: '10.0.0.1',
        changes: { before, after },
      }),
    );
  });

  it('rejects an invalid transition without updating or auditing', async () => {
    const { service, requests, audit, before } = setup();
    await expect(
      service.update(before._id, { status: 'converted' }, 'admin-id', {}),
    ).rejects.toThrow(BadRequestException);
    expect(requests.update).not.toHaveBeenCalled();
    expect(audit.log).not.toHaveBeenCalled();
  });

  it.each([
    ['new', 'contacted', 'contactedAt'],
    ['contacted', 'quoted', 'quotedAt'],
    ['quoted', 'converted', 'convertedAt'],
    ['quoted', 'rejected', 'rejectedAt'],
  ] as const)('records the %s -> %s timestamp', async (from, to, field) => {
    const { service, requests, before } = setup();
    requests.findById.mockResolvedValue({ ...before, status: from });
    await service.update(before._id, { status: to }, 'admin-id', {});
    expect(requests.update).toHaveBeenCalledWith(
      before._id,
      { status: to, [field]: expect.any(Date) },
      from,
    );
  });

  it('preserves a status timestamp when only a note or assignment changes', async () => {
    const { service, requests, before, audit } = setup();
    await service.update(
      before._id,
      { status: 'contacted', adminNote: 'Follow up' },
      'admin-id',
      {},
    );
    expect(requests.update).toHaveBeenCalledWith(
      before._id,
      { status: 'contacted', adminNote: 'Follow up' },
      'contacted',
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'order_request.update' }),
    );
  });

  it('returns a conflict when another admin has changed the status', async () => {
    const { service, requests, audit, before } = setup();
    requests.update.mockResolvedValue(null);
    await expect(service.update(before._id, { status: 'quoted' }, 'admin-id', {})).rejects.toThrow(
      ConflictException,
    );
    expect(audit.log).not.toHaveBeenCalled();
  });

  it('snapshots published theme details and never stores the CAPTCHA token', async () => {
    const { service, requests, before } = setup();
    const result = await service.create(
      { customer: before.customer, themeId: themeSnapshot.themeId, recaptchaToken: 'optional' },
      { ipAddress: '10.0.0.1', userAgent: 'test' },
    );
    expect(result).toMatchObject({
      ...themeSnapshot,
      status: 'new',
      source: 'theme_detail',
    });
    expect(requests.findPublishedThemeSnapshot).toHaveBeenCalledWith({
      themeId: themeSnapshot.themeId,
      themeSlug: undefined,
    });
    expect(result.code).toMatch(/^REQ-\d{8}-\d{4}$/);
    expect(requests.create.mock.calls[0][0]).not.toHaveProperty('recaptchaToken');
  });

  it('retries a code collision using the unique index', async () => {
    const { service, requests, before } = setup();
    requests.create.mockRejectedValueOnce({ code: 11000, keyPattern: { code: 1 } });
    const result = await service.create({ customer: before.customer }, {});
    expect(result.status).toBe('new');
    expect(result.source).toBe('contact_page');
    expect(requests.create).toHaveBeenCalledTimes(2);
  });

  it('rejects an unpublished or deleted theme before creating the request', async () => {
    const { service, requests, before } = setup();
    requests.findPublishedThemeSnapshot.mockResolvedValue(null);
    await expect(
      service.create({ customer: before.customer, themeId: 'hidden' }, {}),
    ).rejects.toThrow(BadRequestException);
    expect(requests.create).not.toHaveBeenCalled();
  });

  it('audits deletion with the saved theme and customer snapshots', async () => {
    const { service, audit, before } = setup();
    await service.remove(before._id, 'admin-id', {});
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'order_request.delete', changes: { before, after: null } }),
    );
  });
});

describe('order request theme resolution', () => {
  it.each([
    ['slug alone', { themeSlug: themeSnapshot.themeSlug }],
    [
      'matching ID and slug',
      { themeId: themeSnapshot.themeId, themeSlug: themeSnapshot.themeSlug },
    ],
    ['slug with a null ID', { themeId: null, themeSlug: themeSnapshot.themeSlug }],
  ])('saves the resolved theme snapshot for %s', async (_label, reference) => {
    const { service, requests, before } = setup();
    const result = await service.create({ customer: before.customer, ...reference }, {});
    expect(requests.findPublishedThemeSnapshot).toHaveBeenCalledWith({
      themeId: reference.themeId,
      themeSlug: reference.themeSlug,
    });
    expect(requests.create).toHaveBeenCalledWith(
      expect.objectContaining({ ...themeSnapshot, source: 'theme_detail' }),
    );
    expect(result).toMatchObject({ ...themeSnapshot, source: 'theme_detail' });
  });

  it.each([
    ['an unavailable slug', { themeSlug: 'hidden' }],
    ['a mismatched pair', { themeId: themeSnapshot.themeId, themeSlug: 'other-theme' }],
    [
      'an unavailable ID with a valid slug',
      { themeId: '507f1f77bcf86cd799439013', themeSlug: themeSnapshot.themeSlug },
    ],
  ])('rejects %s before saving', async (_label, reference) => {
    const { service, requests, before } = setup();
    requests.findPublishedThemeSnapshot.mockResolvedValue(null);
    await expect(service.create({ customer: before.customer, ...reference }, {})).rejects.toThrow(
      BadRequestException,
    );
    expect(requests.findPublishedThemeSnapshot).toHaveBeenCalledWith({
      themeId: reference.themeId,
      themeSlug: reference.themeSlug,
    });
    expect(requests.create).not.toHaveBeenCalled();
  });

  it('preserves an explicit source when resolving a slug', async () => {
    const { service, before } = setup();
    const result = await service.create(
      { customer: before.customer, themeSlug: themeSnapshot.themeSlug, source: 'contact_page' },
      {},
    );
    expect(result).toMatchObject({ ...themeSnapshot, source: 'contact_page' });
  });

  it.each([undefined, null])(
    'allows a request without a theme when themeId is %s',
    async (themeId) => {
      const { service, requests, before } = setup();
      const result = await service.create({ customer: before.customer, themeId }, {});
      expect(requests.findPublishedThemeSnapshot).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        themeId: null,
        themeName: '',
        themeSlug: '',
        source: 'contact_page',
      });
    },
  );
});

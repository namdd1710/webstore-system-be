import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { SettingRecord, SettingWriteInput } from '../domain/setting';
import type { SettingRepository } from './setting.repository';
import { SettingsService } from './settings.service';

function setup() {
  const existing = {
    _id: 'setting-id',
    key: 'siteName',
    value: 'Webstore',
    group: 'public',
  } as SettingRecord;
  const settings = {
    findByKey: vi.fn(async () => existing),
    upsert: vi.fn(async (input: SettingWriteInput) => ({
      ...existing,
      ...input,
      updatedBy: 'admin-id',
    })),
  };
  const audit = { log: vi.fn() };
  const service = new SettingsService(
    settings as unknown as SettingRepository,
    audit as unknown as AuditLogRepository,
  );
  return { service, settings, audit };
}

describe('admin setting mutations', () => {
  it('records both the actor and before/after values in the audit log', async () => {
    const { service, settings, audit } = setup();
    await service.update([{ key: 'siteName', value: 'Edited site', group: 'public' }], 'admin-id', {
      ipAddress: '127.0.0.1',
    });
    expect(settings.upsert).toHaveBeenCalledWith(
      { key: 'siteName', value: 'Edited site', group: 'public' },
      'admin-id',
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'setting.update',
        userId: 'admin-id',
        changes: {
          before: expect.objectContaining({ value: 'Webstore' }),
          after: expect.objectContaining({ value: 'Edited site', updatedBy: 'admin-id' }),
        },
      }),
    );
  });

  it('validates the whole batch before writing any settings', async () => {
    const { service, settings } = setup();
    await expect(
      service.update(
        [
          { key: 'siteName', value: 'Site', group: 'public' },
          { key: 'email', value: { secret: 'should not become public' }, group: 'public' },
        ],
        'admin-id',
        {},
      ),
    ).rejects.toThrow(BadRequestException);
    expect(settings.upsert).not.toHaveBeenCalled();
  });
});

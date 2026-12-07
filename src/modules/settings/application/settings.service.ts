import { BadRequestException, Injectable } from '@nestjs/common';
import type { RequestContext } from '../../../common/http/request-context';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import { PUBLIC_SETTING_KEYS, SettingRecord, SettingWriteInput } from '../domain/setting';
import { SettingRepository } from './setting.repository';

@Injectable()
export class SettingsService {
  constructor(
    private readonly settings: SettingRepository,
    private readonly audit: AuditLogRepository,
  ) {}

  async getPublic(): Promise<Record<string, unknown>> {
    const records = await this.settings.listPublic();
    return Object.fromEntries(records.map(({ key, value }) => [key, value]));
  }

  listAdmin() {
    return this.settings.listAdmin();
  }

  async update(
    input: SettingWriteInput[],
    actorId: string,
    context: RequestContext,
  ): Promise<SettingRecord[]> {
    if (!input.length) throw new BadRequestException('At least one setting is required');
    const keys = input.map((item) => item.key);
    if (new Set(keys).size !== keys.length) {
      throw new BadRequestException('A setting key can only appear once per request');
    }
    for (const item of input) {
      if (
        PUBLIC_SETTING_KEYS.includes(item.key as (typeof PUBLIC_SETTING_KEYS)[number]) &&
        (typeof item.value !== 'string' || item.value.length > 500)
      ) {
        throw new BadRequestException(
          'Public setting values must be strings of at most 500 characters',
        );
      }
    }

    const updated: SettingRecord[] = [];
    for (const item of input) {
      const before = await this.settings.findByKey(item.key);
      const after = await this.settings.upsert(item, actorId);
      await this.audit.log({
        userId: actorId,
        action: before ? 'setting.update' : 'setting.create',
        resource: 'setting',
        resourceId: after._id,
        changes: { before, after },
        ...context,
      });
      updated.push(after);
    }
    return updated;
  }
}

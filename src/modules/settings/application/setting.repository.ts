import type { SettingRecord, SettingWriteInput } from '../domain/setting';

export abstract class SettingRepository {
  abstract listAdmin(): Promise<SettingRecord[]>;
  abstract listPublic(): Promise<SettingRecord[]>;
  abstract findByKey(key: string): Promise<SettingRecord | null>;
  abstract upsert(input: SettingWriteInput, actorId: string): Promise<SettingRecord>;
}

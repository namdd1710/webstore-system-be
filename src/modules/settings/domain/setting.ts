export interface SettingRecord {
  _id: string;
  key: string;
  value: unknown;
  group: string;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SettingWriteInput {
  key: string;
  value: unknown;
  group: string;
}

export const PUBLIC_SETTING_KEYS = ['siteName', 'hotline', 'email'] as const;

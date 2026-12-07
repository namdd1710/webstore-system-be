import type { Model } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import type { Setting } from '../persistence/mongoose/schemas/setting.schema';
import { PUBLIC_SETTING_SEED, SettingsSeedService } from './settings-seed.service';

describe('public setting seed', () => {
  it('preserves edited settings and inserts each missing key once on reruns', async () => {
    const records = new Map<string, Record<string, unknown>>([
      [
        'siteName',
        { key: 'siteName', value: 'Edited site', group: 'public', updatedBy: 'admin-id' },
      ],
    ]);
    const model = {
      createIndexes: vi.fn(),
      updateOne: vi.fn((filter, update, _options) => ({
        exec: async () => {
          if (!records.has(filter.key)) records.set(filter.key, { ...update.$setOnInsert });
        },
      })),
    };
    const seed = new SettingsSeedService(model as unknown as Model<Setting>);
    await seed.run();
    await seed.run();
    expect([...records.keys()].sort()).toEqual(PUBLIC_SETTING_SEED.map((item) => item.key).sort());
    expect(records.get('siteName')).toMatchObject({ value: 'Edited site', updatedBy: 'admin-id' });
    for (const [, update, options] of model.updateOne.mock.calls) {
      expect(Object.keys(update)).toEqual(['$setOnInsert']);
      expect(options).toMatchObject({ upsert: true, timestamps: false });
    }
  });
});

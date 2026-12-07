import 'reflect-metadata';
import { Mongoose } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { MongooseSettingRepository } from './mongoose-setting.repository';
import { Setting, SettingSchema } from './schemas/setting.schema';

describe('public setting visibility', () => {
  it('filters by the explicit public key allowlist, regardless of group', async () => {
    const mongo = new Mongoose();
    const model = mongo.model<Setting>('Setting', SettingSchema);
    const find = model.find.bind(model);
    const query = find({});
    vi.spyOn(query, 'exec').mockResolvedValue([]);
    vi.spyOn(model, 'find').mockImplementation((filter) => {
      query.setQuery(filter!);
      return query;
    });
    await new MongooseSettingRepository(model).listPublic();
    expect(query.getFilter()).toEqual({ key: { $in: ['siteName', 'hotline', 'email'] } });
  });
});

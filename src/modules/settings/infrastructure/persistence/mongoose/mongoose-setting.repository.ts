import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PUBLIC_SETTING_KEYS, SettingRecord, SettingWriteInput } from '../../../domain/setting';
import { SettingRepository } from '../../../application/setting.repository';
import { Setting, SettingDocument } from './schemas/setting.schema';

@Injectable()
export class MongooseSettingRepository extends SettingRepository {
  constructor(@InjectModel(Setting.name) private readonly settings: Model<Setting>) {
    super();
  }

  async listAdmin(): Promise<SettingRecord[]> {
    return (await this.settings.find().sort({ group: 1, key: 1 }).exec()).map((item) =>
      this.toRecord(item),
    );
  }

  async listPublic(): Promise<SettingRecord[]> {
    return (
      await this.settings
        .find({ key: { $in: PUBLIC_SETTING_KEYS } })
        .sort({ key: 1 })
        .exec()
    ).map((item) => this.toRecord(item));
  }

  async findByKey(key: string): Promise<SettingRecord | null> {
    const item = await this.settings.findOne({ key }).exec();
    return item ? this.toRecord(item) : null;
  }

  async upsert(input: SettingWriteInput, actorId: string): Promise<SettingRecord> {
    const setting = await this.settings
      .findOneAndUpdate(
        { key: input.key },
        { $set: { value: input.value, group: input.group, updatedBy: actorId } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      )
      .exec();
    return this.toRecord(setting!);
  }

  private toRecord(setting: SettingDocument): SettingRecord {
    const result = setting.toObject({ flattenObjectIds: true }) as unknown as SettingRecord;
    return { ...result, _id: setting._id.toString() };
  }
}

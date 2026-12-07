import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Setting } from '../persistence/mongoose/schemas/setting.schema';

export const PUBLIC_SETTING_SEED = [
  { key: 'siteName', value: 'Webstore', group: 'public' },
  { key: 'hotline', value: '+84 900 000 000', group: 'public' },
  { key: 'email', value: 'hello@webstore.local', group: 'public' },
] as const;

@Injectable()
export class SettingsSeedService implements OnApplicationBootstrap {
  constructor(@InjectModel(Setting.name) private readonly settings: Model<Setting>) {}

  onApplicationBootstrap(): Promise<void> {
    return this.run();
  }

  async run(): Promise<void> {
    await this.settings.createIndexes();
    const seededAt = new Date();
    await Promise.all(
      PUBLIC_SETTING_SEED.map(({ key, ...values }) =>
        this.settings
          .updateOne(
            { key },
            {
              $setOnInsert: {
                key,
                ...values,
                updatedBy: null,
                createdAt: seededAt,
                updatedAt: seededAt,
              },
            },
            { upsert: true, runValidators: true, timestamps: false },
          )
          .exec(),
      ),
    );
  }
}

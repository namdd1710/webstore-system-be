import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type SettingDocument = HydratedDocument<Setting>;

@Schema({ collection: 'settings', timestamps: true })
export class Setting {
  @Prop({ type: String, required: true, unique: true, trim: true, lowercase: false })
  key!: string;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  value!: unknown;

  @Prop({ type: String, required: true, trim: true, index: true })
  group!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'AdminUser' })
  updatedBy!: Types.ObjectId | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const SettingSchema = SchemaFactory.createForClass(Setting);
SettingSchema.index({ group: 1, key: 1 });

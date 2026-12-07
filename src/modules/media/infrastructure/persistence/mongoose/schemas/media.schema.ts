import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type MediaDocument = HydratedDocument<Media>;

@Schema({ collection: 'media', timestamps: true })
export class Media {
  @Prop({ type: String, required: true, trim: true })
  filename!: string;

  @Prop({ type: String, required: true, trim: true })
  originalName!: string;

  @Prop({ type: String, required: true, trim: true })
  mimeType!: string;

  @Prop({ type: Number, required: true, min: 0 })
  size!: number;

  @Prop({ type: String, required: true, trim: true })
  url!: string;

  @Prop({ type: String, default: '' })
  key!: string;

  @Prop({ type: String, enum: ['r2', 's3'], default: 'r2' })
  provider!: 'r2' | 's3';

  @Prop({ type: String, enum: ['image', 'file'], required: true })
  type!: 'image' | 'file';

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'AdminUser' })
  uploadedBy!: Types.ObjectId | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const MediaSchema = SchemaFactory.createForClass(Media);
MediaSchema.index({ createdAt: -1 });

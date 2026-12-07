import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TagDocument = HydratedDocument<Tag>;

@Schema({ collection: 'tags', timestamps: true })
export class Tag {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, unique: true, trim: true, lowercase: true })
  slug!: string;

  @Prop({ type: Number, default: 0, min: 0 })
  themeCount!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const TagSchema = SchemaFactory.createForClass(Tag);

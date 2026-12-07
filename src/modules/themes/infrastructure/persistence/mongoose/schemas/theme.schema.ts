import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ThemeDocument = HydratedDocument<Theme>;

@Schema({ _id: false })
class ThemeStats {
  @Prop({ type: Number, default: 0, min: 0 })
  views!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  orderRequestCount!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  ratingAvg!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  ratingCount!: number;
}

@Schema({ _id: false })
class ThemeSeo {
  @Prop({ type: String, default: '' })
  title!: string;

  @Prop({ type: String, default: '' })
  description!: string;

  @Prop({ type: [String], default: [] })
  keywords!: string[];

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'Media' })
  ogImage!: Types.ObjectId | null;
}

@Schema({ collection: 'themes', timestamps: true })
export class Theme {
  @Prop({ type: String, required: true, trim: true, maxlength: 160 })
  name!: string;

  @Prop({ type: String, required: true, unique: true, trim: true, lowercase: true })
  slug!: string;

  @Prop({ type: String, default: '', maxlength: 300 })
  shortDescription!: string;

  @Prop({ type: String, default: '' })
  description!: string;

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Category' }], default: [] })
  categoryIds!: Types.ObjectId[];

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Tag' }], default: [] })
  tagIds!: Types.ObjectId[];

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'Media' })
  thumbnail!: Types.ObjectId | null;

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Media' }], default: [] })
  gallery!: Types.ObjectId[];

  @Prop({ type: String, default: '' })
  demoUrl!: string;

  @Prop({ type: String, enum: ['internal', 'external'], default: 'internal' })
  demoType!: 'internal' | 'external';

  @Prop({ type: Number, default: 0, min: 0 })
  price!: number;

  @Prop({ type: Number, default: null, min: 0 })
  salePrice!: number | null;

  @Prop({ type: String, default: 'VND', trim: true, uppercase: true })
  currency!: string;

  @Prop({ type: [String], default: [] })
  licenseTypes!: string[];

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'Media' })
  fileId!: Types.ObjectId | null;

  @Prop({ type: String, default: '' })
  currentVersion!: string;

  @Prop({ type: [String], default: [] })
  techStack!: string[];

  @Prop({ type: String, enum: ['draft', 'published', 'archived'], default: 'draft' })
  status!: 'draft' | 'published' | 'archived';

  @Prop({ type: Boolean, default: false })
  isFeatured!: boolean;

  @Prop({ type: ThemeStats, default: () => ({}) })
  stats!: ThemeStats;

  @Prop({ type: ThemeSeo, default: () => ({}) })
  seo!: ThemeSeo;

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'AdminUser' })
  createdBy!: Types.ObjectId | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'AdminUser' })
  updatedBy!: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  publishedAt!: Date | null;

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const ThemeSchema = SchemaFactory.createForClass(Theme);
ThemeSchema.index({ status: 1, isFeatured: 1, createdAt: -1 });
ThemeSchema.index({ categoryIds: 1, status: 1 });
ThemeSchema.index({ name: 'text', shortDescription: 'text', 'seo.title': 'text' });
ThemeSchema.index({ price: 1 });

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PermissionDocument = HydratedDocument<Permission>;

@Schema({ collection: 'permissions', timestamps: true })
export class Permission {
  @Prop({ required: true, unique: true, trim: true, index: true })
  slug!: string;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, trim: true, index: true })
  group!: string;

  @Prop({ default: '' })
  description!: string;

  @Prop({ default: true })
  isSystem!: boolean;

  @Prop({ default: 0 })
  order!: number;
}

export const PermissionSchema = SchemaFactory.createForClass(Permission);
PermissionSchema.index({ group: 1, order: 1 });

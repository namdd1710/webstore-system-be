import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PermissionDocument = HydratedDocument<Permission>;

@Schema({ collection: 'permissions', timestamps: true })
export class Permission {
  @Prop({ type: String, required: true, unique: true, trim: true })
  slug!: string;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, trim: true })
  group!: string;

  @Prop({ type: String, default: '' })
  description!: string;

  @Prop({ type: Boolean, default: true })
  isSystem!: boolean;

  @Prop({ type: Number, default: 0 })
  order!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const PermissionSchema = SchemaFactory.createForClass(Permission);
PermissionSchema.index({ group: 1, order: 1 });

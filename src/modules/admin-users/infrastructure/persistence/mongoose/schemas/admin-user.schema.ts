import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type AdminUserDocument = HydratedDocument<AdminUser>;

@Schema({ collection: 'admin_users', timestamps: true })
export class AdminUser {
  @Prop({ type: String, required: true, unique: true, trim: true, lowercase: true })
  email!: string;

  @Prop({ type: String, required: true, select: false })
  passwordHash!: string;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, default: '' })
  avatar!: string;

  @Prop({ type: String, enum: ['active', 'banned'], default: 'active', index: true })
  status!: 'active' | 'banned';

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Role' }], default: [] })
  roleIds!: Types.ObjectId[];

  @Prop({ type: Date })
  lastLoginAt?: Date;

  createdAt!: Date;
  updatedAt!: Date;
}

export const AdminUserSchema = SchemaFactory.createForClass(AdminUser);

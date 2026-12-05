import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { Permission } from './permission.schema';

export type RoleDocument = HydratedDocument<Role>;

@Schema({ collection: 'roles', timestamps: true })
export class Role {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, unique: true, trim: true, lowercase: true })
  slug!: string;

  @Prop({ type: String, default: '' })
  description!: string;

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: Permission.name }], default: [] })
  permissionIds!: Types.ObjectId[];

  @Prop({ type: Boolean, default: false })
  isSystem!: boolean;

  createdAt!: Date;
  updatedAt!: Date;
}

export const RoleSchema = SchemaFactory.createForClass(Role);

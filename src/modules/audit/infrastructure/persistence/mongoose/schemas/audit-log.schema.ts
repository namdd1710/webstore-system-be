import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ collection: 'audit_logs', timestamps: true })
export class AuditLog {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'AdminUser', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true })
  action!: string;

  @Prop({ type: String, required: true })
  resource!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  resourceId!: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  changes!: Record<string, unknown>;

  @Prop({ type: String, default: '' })
  ipAddress!: string;

  @Prop({ type: String, default: '' })
  userAgent!: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ userId: 1, createdAt: -1 });
AuditLogSchema.index({ resource: 1, resourceId: 1 });
AuditLogSchema.index({ createdAt: -1 });

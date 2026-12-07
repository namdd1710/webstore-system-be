import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { ORDER_REQUEST_STATUSES } from '../../../../domain/order-request';

export type OrderRequestDocument = HydratedDocument<OrderRequest>;

@Schema({ _id: false })
class OrderRequestCustomer {
  @Prop({ type: String, required: true, trim: true, maxlength: 120 })
  name!: string;

  @Prop({ type: String, required: true, trim: true, lowercase: true, maxlength: 254 })
  email!: string;

  @Prop({ type: String, required: true, trim: true, maxlength: 40 })
  phone!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 160 })
  company!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 300 })
  address!: string;

  @Prop({ type: String, default: '', maxlength: 2000 })
  note!: string;
}

@Schema({ collection: 'order_requests', timestamps: true })
export class OrderRequest {
  @Prop({ type: String, required: true, unique: true, trim: true })
  code!: string;

  @Prop({ type: OrderRequestCustomer, required: true })
  customer!: OrderRequestCustomer;

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'Theme' })
  themeId!: Types.ObjectId | null;

  @Prop({ type: String, default: '' })
  themeName!: string;

  @Prop({ type: String, default: '' })
  themeSlug!: string;

  @Prop({ type: Number, default: null, min: 0 })
  budget!: number | null;

  @Prop({ type: String, default: '', trim: true, maxlength: 120 })
  timeline!: string;

  @Prop({ type: String, default: '', maxlength: 4000 })
  message!: string;

  @Prop({ type: String, enum: ORDER_REQUEST_STATUSES, default: 'new', index: true })
  status!: (typeof ORDER_REQUEST_STATUSES)[number];

  @Prop({ type: String, default: '', maxlength: 4000 })
  adminNote!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null, ref: 'AdminUser' })
  assignedToId!: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  contactedAt!: Date | null;

  @Prop({ type: Date, default: null })
  quotedAt!: Date | null;

  @Prop({ type: Date, default: null })
  convertedAt!: Date | null;

  @Prop({ type: Date, default: null })
  rejectedAt!: Date | null;

  @Prop({ type: String, required: true, default: 'theme_detail', trim: true })
  source!: string;

  @Prop({ type: String, default: '' })
  ipAddress!: string;

  @Prop({ type: String, default: '' })
  userAgent!: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const OrderRequestSchema = SchemaFactory.createForClass(OrderRequest);
OrderRequestSchema.index({ status: 1, createdAt: -1 });
OrderRequestSchema.index({ themeId: 1, createdAt: -1 });
OrderRequestSchema.index({ 'customer.email': 1 });
OrderRequestSchema.index({ 'customer.phone': 1 });

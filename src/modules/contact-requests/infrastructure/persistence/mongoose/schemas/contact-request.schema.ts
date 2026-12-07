import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { CONTACT_REQUEST_STATUSES } from '../../../../domain/contact-request';

export type ContactRequestDocument = HydratedDocument<ContactRequest>;

@Schema({ collection: 'contact_requests', timestamps: true })
export class ContactRequest {
  @Prop({ type: String, required: true, trim: true, maxlength: 120 })
  name!: string;

  @Prop({ type: String, required: true, trim: true, lowercase: true, maxlength: 254 })
  email!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 40 })
  phone!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 200 })
  subject!: string;

  @Prop({ type: String, required: true, maxlength: 4000 })
  message!: string;

  @Prop({ type: String, enum: CONTACT_REQUEST_STATUSES, default: 'new', index: true })
  status!: (typeof CONTACT_REQUEST_STATUSES)[number];

  @Prop({ type: String, default: '', maxlength: 4000 })
  adminNote!: string;

  @Prop({ type: String, default: '' })
  ipAddress!: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const ContactRequestSchema = SchemaFactory.createForClass(ContactRequest);
ContactRequestSchema.index({ status: 1, createdAt: -1 });
ContactRequestSchema.index({ email: 1, createdAt: -1 });

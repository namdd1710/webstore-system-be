import 'reflect-metadata';
import { Mongoose, Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { ContactRequestSchema } from '../../../../contact-requests/infrastructure/persistence/mongoose/schemas/contact-request.schema';
import { SettingSchema } from '../../../../settings/infrastructure/persistence/mongoose/schemas/setting.schema';
import { OrderRequestSchema } from './schemas/order-request.schema';

describe('lead and setting persistence contracts', () => {
  const mongo = new Mongoose();
  const orders = mongo.model('OrderRequest', OrderRequestSchema);
  const contacts = mongo.model('ContactRequest', ContactRequestSchema);
  const settings = mongo.model('Setting', SettingSchema);

  it('casts references to ObjectIds and stores the required customer snapshot', () => {
    const id = new Types.ObjectId().toString();
    const order = new orders({
      code: 'REQ-20261207-0042',
      customer: { name: 'A', email: 'a@example.com', phone: '123' },
      themeId: id,
      assignedToId: id,
    });
    expect(order.themeId).toBeInstanceOf(Types.ObjectId);
    expect(order.assignedToId).toBeInstanceOf(Types.ObjectId);
    expect(order.validateSync()).toBeUndefined();
    expect(order.status).toBe('new');
    for (const field of ['contactedAt', 'quotedAt', 'convertedAt', 'rejectedAt'] as const)
      expect(order[field]).toBeNull();
    expect(new orders({ code: 'REQ-20261207-0043' }).validateSync()).toBeDefined();
    expect(new settings({ updatedBy: id }).updatedBy).toBeInstanceOf(Types.ObjectId);
    expect(new contacts({ name: 'A', email: 'a@example.com', message: 'Hello' }).status).toBe(
      'new',
    );
  });

  it('uses the brief collection names and declares uniqueness and lead lookup indexes', () => {
    expect(OrderRequestSchema.get('collection')).toBe('order_requests');
    expect(ContactRequestSchema.get('collection')).toBe('contact_requests');
    expect(SettingSchema.get('collection')).toBe('settings');
    expect(OrderRequestSchema.indexes()).toContainEqual([
      { code: 1 },
      expect.objectContaining({ unique: true }),
    ]);
    for (const fields of [
      { status: 1, createdAt: -1 },
      { themeId: 1, createdAt: -1 },
      { 'customer.email': 1 },
      { 'customer.phone': 1 },
    ]) {
      expect(OrderRequestSchema.indexes()).toContainEqual([fields, expect.any(Object)]);
    }
    expect(SettingSchema.indexes()).toContainEqual([
      { key: 1 },
      expect.objectContaining({ unique: true }),
    ]);
  });
});

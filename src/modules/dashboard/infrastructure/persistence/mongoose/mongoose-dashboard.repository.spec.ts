import type { Model } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import type { ContactRequest } from '../../../../contact-requests/infrastructure/persistence/mongoose/schemas/contact-request.schema';
import type { OrderRequest } from '../../../../order-requests/infrastructure/persistence/mongoose/schemas/order-request.schema';
import type { Theme } from '../../../../themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import { MongooseDashboardRepository } from './mongoose-dashboard.repository';

describe('dashboard counters', () => {
  it('excludes soft-deleted themes and counts only new leads plus all contacts', async () => {
    const themes = { countDocuments: vi.fn(() => ({ exec: async () => 4 })) };
    const orders = { countDocuments: vi.fn(() => ({ exec: async () => 2 })) };
    const contacts = { countDocuments: vi.fn(() => ({ exec: async () => 3 })) };
    const repository = new MongooseDashboardRepository(
      themes as unknown as Model<Theme>,
      orders as unknown as Model<OrderRequest>,
      contacts as unknown as Model<ContactRequest>,
    );
    expect(await repository.stats()).toEqual({ themes: 4, newLeads: 2, contacts: 3 });
    expect(themes.countDocuments).toHaveBeenCalledWith({ deletedAt: null });
    expect(orders.countDocuments).toHaveBeenCalledWith({ status: 'new' });
    expect(contacts.countDocuments).toHaveBeenCalledWith({});
  });
});

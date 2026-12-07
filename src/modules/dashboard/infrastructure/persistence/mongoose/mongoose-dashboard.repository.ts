import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ContactRequest } from '../../../../contact-requests/infrastructure/persistence/mongoose/schemas/contact-request.schema';
import { OrderRequest } from '../../../../order-requests/infrastructure/persistence/mongoose/schemas/order-request.schema';
import { Theme } from '../../../../themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import { DashboardRepository } from '../../../application/dashboard.repository';
import type { DashboardStats } from '../../../domain/dashboard';

@Injectable()
export class MongooseDashboardRepository extends DashboardRepository {
  constructor(
    @InjectModel(Theme.name) private readonly themes: Model<Theme>,
    @InjectModel(OrderRequest.name) private readonly orderRequests: Model<OrderRequest>,
    @InjectModel(ContactRequest.name) private readonly contactRequests: Model<ContactRequest>,
  ) {
    super();
  }

  async stats(): Promise<DashboardStats> {
    const [themes, newLeads, contacts] = await Promise.all([
      this.themes.countDocuments({ deletedAt: null }).exec(),
      this.orderRequests.countDocuments({ status: 'new' }).exec(),
      this.contactRequests.countDocuments({}).exec(),
    ]);
    return { themes, newLeads, contacts };
  }
}

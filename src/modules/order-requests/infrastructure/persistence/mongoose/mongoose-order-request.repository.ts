import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Theme } from '../../../../themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import { AdminUser } from '../../../../admin-users/infrastructure/persistence/mongoose/schemas/admin-user.schema';
import {
  CreateOrderRequestInput,
  OrderRequestListQuery,
  OrderRequestPage,
  OrderRequestRecord,
  OrderRequestStatus,
} from '../../../domain/order-request';
import {
  OrderRequestCreateRecord,
  OrderRequestRepository,
  OrderRequestThemeSnapshot,
} from '../../../application/order-request.repository';
import { OrderRequest, OrderRequestDocument } from './schemas/order-request.schema';

@Injectable()
export class MongooseOrderRequestRepository extends OrderRequestRepository {
  constructor(
    @InjectModel(OrderRequest.name) private readonly requests: Model<OrderRequest>,
    @InjectModel(Theme.name) private readonly themes: Model<Theme>,
    @InjectModel(AdminUser.name) private readonly admins: Model<AdminUser>,
  ) {
    super();
  }

  async findPublishedThemeSnapshot(
    reference: Pick<CreateOrderRequestInput, 'themeId' | 'themeSlug'>,
  ): Promise<OrderRequestThemeSnapshot | null> {
    const filter: FilterQuery<Theme> = { status: 'published', deletedAt: null };
    if (reference.themeId) filter._id = reference.themeId;
    if (reference.themeSlug) filter.slug = reference.themeSlug;
    const theme = await this.themes.findOne(filter, 'name slug').exec();
    return theme
      ? { themeId: theme._id.toString(), themeName: theme.name, themeSlug: theme.slug }
      : null;
  }

  async create(input: OrderRequestCreateRecord): Promise<OrderRequestRecord> {
    return this.toRecord(await this.requests.create(input));
  }

  async list(query: OrderRequestListQuery): Promise<OrderRequestPage> {
    const filter: FilterQuery<OrderRequest> = {};
    if (query.status) filter.status = query.status;
    if (query.search) {
      const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const search = new RegExp(escaped, 'i');
      filter.$or = [
        { code: search },
        { 'customer.name': search },
        { 'customer.email': search },
        { 'customer.phone': search },
        { themeName: search },
      ];
    }
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const [items, total] = await Promise.all([
      this.requests
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.requests.countDocuments(filter).exec(),
    ]);
    return {
      items: items.map((item) => this.toRecord(item)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string): Promise<OrderRequestRecord | null> {
    const request = await this.requests.findById(id).exec();
    return request ? this.toRecord(request) : null;
  }

  async update(
    id: string,
    input: Partial<OrderRequestRecord>,
    expectedStatus: OrderRequestStatus,
  ): Promise<OrderRequestRecord | null> {
    if (
      input.assignedToId &&
      !(await this.admins.exists({ _id: input.assignedToId, status: 'active' }))
    ) {
      throw new BadRequestException('assignedToId must reference an active admin');
    }
    const request = await this.requests
      .findOneAndUpdate(
        { _id: id, status: expectedStatus },
        { $set: input },
        { new: true, runValidators: true },
      )
      .exec();
    return request ? this.toRecord(request) : null;
  }

  async delete(id: string): Promise<boolean> {
    return (await this.requests.deleteOne({ _id: id }).exec()).deletedCount === 1;
  }

  private toRecord(request: OrderRequestDocument): OrderRequestRecord {
    const result = request.toObject({ flattenObjectIds: true }) as unknown as OrderRequestRecord;
    return { ...result, _id: request._id.toString() };
  }
}

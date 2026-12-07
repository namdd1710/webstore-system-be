import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import {
  ContactRequestListQuery,
  ContactRequestPage,
  ContactRequestRecord,
} from '../../../domain/contact-request';
import {
  ContactRequestCreateRecord,
  ContactRequestRepository,
} from '../../../application/contact-request.repository';
import { ContactRequest, ContactRequestDocument } from './schemas/contact-request.schema';

@Injectable()
export class MongooseContactRequestRepository extends ContactRequestRepository {
  constructor(@InjectModel(ContactRequest.name) private readonly requests: Model<ContactRequest>) {
    super();
  }

  async create(input: ContactRequestCreateRecord): Promise<ContactRequestRecord> {
    return this.toRecord(await this.requests.create(input));
  }

  async list(query: ContactRequestListQuery): Promise<ContactRequestPage> {
    const filter: FilterQuery<ContactRequest> = {};
    if (query.status) filter.status = query.status;
    if (query.search) {
      const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const search = new RegExp(escaped, 'i');
      filter.$or = [{ name: search }, { email: search }, { phone: search }, { subject: search }];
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

  async findById(id: string): Promise<ContactRequestRecord | null> {
    const request = await this.requests.findById(id).exec();
    return request ? this.toRecord(request) : null;
  }

  async update(
    id: string,
    input: Partial<ContactRequestRecord>,
  ): Promise<ContactRequestRecord | null> {
    const request = await this.requests
      .findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true })
      .exec();
    return request ? this.toRecord(request) : null;
  }

  private toRecord(request: ContactRequestDocument): ContactRequestRecord {
    const result = request.toObject({ flattenObjectIds: true }) as unknown as ContactRequestRecord;
    return { ...result, _id: request._id.toString() };
  }
}

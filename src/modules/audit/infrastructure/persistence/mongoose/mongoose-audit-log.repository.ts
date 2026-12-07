import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  AuditEntry,
  AuditLogListQuery,
  AuditLogPage,
  AuditLogRepository,
} from '../../../application/audit-log.repository';
import { AuditLog } from './schemas/audit-log.schema';

@Injectable()
export class MongooseAuditLogRepository extends AuditLogRepository {
  constructor(@InjectModel(AuditLog.name) private readonly logs: Model<AuditLog>) {
    super();
  }

  async log(entry: AuditEntry): Promise<void> {
    await this.logs.create(entry);
  }

  async list(query: AuditLogListQuery): Promise<AuditLogPage> {
    const filter: Record<string, unknown> = {};
    if (query.resource) filter.resource = query.resource;
    if (query.action) filter.action = query.action;
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 50));
    const [items, total] = await Promise.all([
      this.logs
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.logs.countDocuments(filter).exec(),
    ]);
    return {
      items: items.map((item) => {
        const record = item.toObject({ flattenObjectIds: true });
        return { ...record, _id: item._id.toString() };
      }),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}

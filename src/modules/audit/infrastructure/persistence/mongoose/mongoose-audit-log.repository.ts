import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuditEntry, AuditLogRepository } from '../../../application/audit-log.repository';
import { AuditLog } from './schemas/audit-log.schema';

@Injectable()
export class MongooseAuditLogRepository extends AuditLogRepository {
  constructor(@InjectModel(AuditLog.name) private readonly logs: Model<AuditLog>) {
    super();
  }

  async log(entry: AuditEntry): Promise<void> {
    await this.logs.create(entry);
  }
}

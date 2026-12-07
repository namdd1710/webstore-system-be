import { Injectable } from '@nestjs/common';
import { AuditLogListQuery, AuditLogRepository } from './audit-log.repository';

@Injectable()
export class AuditService {
  constructor(private readonly audit: AuditLogRepository) {}

  list(query: AuditLogListQuery) {
    return this.audit.list(query);
  }
}

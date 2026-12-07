import type { RequestContext } from '../../../common/http/request-context';

export interface AuditEntry extends RequestContext {
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  changes?: Record<string, unknown>;
}

export interface AuditLogListQuery {
  page?: number;
  limit?: number;
  resource?: string;
  action?: string;
}

export interface AuditLogPage {
  items: Record<string, unknown>[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export abstract class AuditLogRepository {
  abstract log(entry: AuditEntry): Promise<void>;
  abstract list(query: AuditLogListQuery): Promise<AuditLogPage>;
}

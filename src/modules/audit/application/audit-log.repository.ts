import type { RequestContext } from '../../../common/http/request-context';

export interface AuditEntry extends RequestContext {
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  changes?: Record<string, unknown>;
}

export abstract class AuditLogRepository {
  abstract log(entry: AuditEntry): Promise<void>;
}

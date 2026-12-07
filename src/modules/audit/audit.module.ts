import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditLogRepository } from './application/audit-log.repository';
import { AuditService } from './application/audit.service';
import { MongooseAuditLogRepository } from './infrastructure/persistence/mongoose/mongoose-audit-log.repository';
import {
  AuditLog,
  AuditLogSchema,
} from './infrastructure/persistence/mongoose/schemas/audit-log.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: AuditLog.name, schema: AuditLogSchema }])],
  providers: [AuditService, { provide: AuditLogRepository, useClass: MongooseAuditLogRepository }],
  exports: [AuditLogRepository, AuditService],
})
export class AuditModule {}

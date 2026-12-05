import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditLogRepository } from './application/audit-log.repository';
import { MongooseAuditLogRepository } from './infrastructure/persistence/mongoose/mongoose-audit-log.repository';
import {
  AuditLog,
  AuditLogSchema,
} from './infrastructure/persistence/mongoose/schemas/audit-log.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: AuditLog.name, schema: AuditLogSchema }])],
  providers: [{ provide: AuditLogRepository, useClass: MongooseAuditLogRepository }],
  exports: [AuditLogRepository],
})
export class AuditModule {}

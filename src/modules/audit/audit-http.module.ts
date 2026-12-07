import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { AuditModule } from './audit.module';
import { AuditController } from './presentation/http/audit.controller';

@Module({
  imports: [AuditModule, AuthModule, RbacModule],
  controllers: [AuditController],
})
export class AuditHttpModule {}

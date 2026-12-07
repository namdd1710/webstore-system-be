import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { AdminUsersModule } from './admin-users.module';
import { AdminUsersService } from './application/admin-users.service';
import { AdminUsersController } from './presentation/http/admin-users.controller';

@Module({
  imports: [AdminUsersModule, AuditModule, AuthModule, RbacModule],
  controllers: [AdminUsersController],
  providers: [AdminUsersService],
})
export class AdminUsersHttpModule {}

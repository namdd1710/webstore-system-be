import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminUsersModule } from '../admin-users/admin-users.module';
import { AuditModule } from '../audit/audit.module';
import { RefreshTokensModule } from '../auth/refresh-tokens.module';
import { RbacRepository } from './application/rbac.repository';
import { RbacService } from './application/rbac.service';
import { MongooseRbacRepository } from './infrastructure/persistence/mongoose/mongoose-rbac.repository';
import { RbacController } from './presentation/http/rbac.controller';
import { BootstrapSeedService } from './infrastructure/seed/bootstrap-seed.service';
import { AuthorizePermissionsUseCase } from './application/use-cases/authorize-permissions.use-case';
import {
  Permission,
  PermissionSchema,
} from './infrastructure/persistence/mongoose/schemas/permission.schema';
import { Role, RoleSchema } from './infrastructure/persistence/mongoose/schemas/role.schema';
import { PermissionGuard } from './presentation/http/permission.guard';

@Module({
  imports: [
    AdminUsersModule,
    AuditModule,
    RefreshTokensModule,
    MongooseModule.forFeature([
      { name: Permission.name, schema: PermissionSchema },
      { name: Role.name, schema: RoleSchema },
    ]),
  ],
  controllers: [RbacController],
  providers: [
    AuthorizePermissionsUseCase,
    PermissionGuard,
    RbacService,
    BootstrapSeedService,
    { provide: RbacRepository, useClass: MongooseRbacRepository },
  ],
  exports: [PermissionGuard, AuthorizePermissionsUseCase, RbacService],
})
export class RbacModule {}

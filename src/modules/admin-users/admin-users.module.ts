import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Role, RoleSchema } from '../rbac/infrastructure/persistence/mongoose/schemas/role.schema';
import { AdminUserRepository } from './application/admin-user.repository';
import { MongooseAdminUserRepository } from './infrastructure/persistence/mongoose/mongoose-admin-user.repository';
import {
  AdminUser,
  AdminUserSchema,
} from './infrastructure/persistence/mongoose/schemas/admin-user.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AdminUser.name, schema: AdminUserSchema },
      { name: Role.name, schema: RoleSchema },
    ]),
  ],
  providers: [{ provide: AdminUserRepository, useClass: MongooseAdminUserRepository }],
  exports: [AdminUserRepository],
})
export class AdminUsersModule {}

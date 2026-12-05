import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminUserRepository } from './application/admin-user.repository';
import { MongooseAdminUserRepository } from './infrastructure/persistence/mongoose/mongoose-admin-user.repository';
import {
  AdminUser,
  AdminUserSchema,
} from './infrastructure/persistence/mongoose/schemas/admin-user.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: AdminUser.name, schema: AdminUserSchema }])],
  providers: [{ provide: AdminUserRepository, useClass: MongooseAdminUserRepository }],
  exports: [AdminUserRepository],
})
export class AdminUsersModule {}

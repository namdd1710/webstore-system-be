import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AdminUserRepository } from '../../../application/admin-user.repository';
import type { AdminUser as AdminUserRecord } from '../../../domain/admin-user';
import { AdminUser, AdminUserDocument } from './schemas/admin-user.schema';

@Injectable()
export class MongooseAdminUserRepository extends AdminUserRepository {
  constructor(@InjectModel(AdminUser.name) private readonly users: Model<AdminUser>) {
    super();
  }

  async findByEmail(email: string): Promise<AdminUserRecord | null> {
    const user = await this.users.findOne({ email }).select('+passwordHash').exec();
    return user ? this.toRecord(user) : null;
  }

  async findById(id: string): Promise<AdminUserRecord | null> {
    const user = await this.users.findById(id).exec();
    return user ? this.toRecord(user) : null;
  }

  async recordLogin(id: string, at: Date): Promise<void> {
    await this.users.updateOne({ _id: id }, { $set: { lastLoginAt: at } }).exec();
  }

  async findIdsByRole(roleId: string): Promise<string[]> {
    const ids = await this.users.find({ roleIds: roleId }).distinct('_id').exec();
    return ids.map(String);
  }

  private toRecord(user: AdminUserDocument): AdminUserRecord {
    return {
      _id: user._id.toString(),
      email: user.email,
      passwordHash: user.passwordHash,
      name: user.name,
      avatar: user.avatar,
      status: user.status,
      roleIds: user.roleIds.map(String),
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

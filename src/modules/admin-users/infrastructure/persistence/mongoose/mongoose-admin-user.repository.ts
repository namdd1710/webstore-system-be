import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AdminUserRepository, AdminUserWrite } from '../../../application/admin-user.repository';
import type { AdminUser as AdminUserRecord } from '../../../domain/admin-user';
import { Role } from '../../../../rbac/infrastructure/persistence/mongoose/schemas/role.schema';
import { AdminUser, AdminUserDocument } from './schemas/admin-user.schema';

@Injectable()
export class MongooseAdminUserRepository extends AdminUserRepository {
  constructor(
    @InjectModel(AdminUser.name) private readonly users: Model<AdminUser>,
    @InjectModel(Role.name) private readonly roles: Model<Role>,
  ) {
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

  async list(): Promise<AdminUserRecord[]> {
    const users = await this.users.find().sort({ createdAt: -1 }).exec();
    return users.map((user) => this.toRecord(user));
  }

  async create(input: AdminUserWrite): Promise<AdminUserRecord> {
    const user = await this.users.create({
      ...input,
      avatar: input.avatar ?? '',
      roleIds: input.roleIds.map((id) => new Types.ObjectId(id)),
    });
    return this.toRecord(user);
  }

  async update(id: string, input: Partial<AdminUserWrite>): Promise<AdminUserRecord | null> {
    const patch: Record<string, unknown> = { ...input };
    if (input.roleIds) patch.roleIds = input.roleIds.map((roleId) => new Types.ObjectId(roleId));
    const user = await this.users.findByIdAndUpdate(id, { $set: patch }, { new: true }).exec();
    return user ? this.toRecord(user) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.users.deleteOne({ _id: id }).exec();
    return result.deletedCount === 1;
  }

  async countRoles(roleIds: string[]): Promise<number> {
    if (roleIds.length === 0) return 0;
    return this.roles.countDocuments({ _id: { $in: roleIds } }).exec();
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

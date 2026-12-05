import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RbacRepository } from '../../../application/rbac.repository';
import type { CreateRole, PermissionRecord, RoleRecord, UpdateRole } from '../../../domain/role';
import { Permission } from './schemas/permission.schema';
import { Role, RoleDocument } from './schemas/role.schema';

@Injectable()
export class MongooseRbacRepository extends RbacRepository {
  constructor(
    @InjectModel(Permission.name) private readonly permissions: Model<Permission>,
    @InjectModel(Role.name) private readonly roles: Model<Role>,
  ) {
    super();
  }

  async listPermissions(): Promise<PermissionRecord[]> {
    const permissions = await this.permissions.find().sort({ group: 1, order: 1, slug: 1 }).exec();
    return permissions.map((permission) => ({
      ...permission.toObject(),
      _id: permission._id.toString(),
    }));
  }

  countPermissions(ids: string[]): Promise<number> {
    return this.permissions.countDocuments({ _id: { $in: ids } }).exec();
  }

  async listRoles(): Promise<RoleRecord[]> {
    return (await this.roles.find().sort({ createdAt: 1, slug: 1 }).exec()).map(this.toRecord);
  }

  async findRole(id: string): Promise<RoleRecord | null> {
    const role = await this.roles.findById(id).exec();
    return role ? this.toRecord(role) : null;
  }

  async findRolesByIds(ids: string[]): Promise<RoleRecord[]> {
    return (await this.roles.find({ _id: { $in: ids } }).exec()).map(this.toRecord);
  }

  async createRole(input: CreateRole): Promise<RoleRecord> {
    try {
      return this.toRecord(await this.roles.create({ ...input, isSystem: false }));
    } catch (error) {
      this.rethrowDuplicate(error);
    }
  }

  async updateRole(id: string, input: UpdateRole): Promise<RoleRecord | null> {
    try {
      const role = await this.roles
        .findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true })
        .exec();
      return role ? this.toRecord(role) : null;
    } catch (error) {
      this.rethrowDuplicate(error);
    }
  }

  async deleteRole(id: string): Promise<boolean> {
    return (await this.roles.deleteOne({ _id: id, isSystem: false }).exec()).deletedCount === 1;
  }

  private toRecord(role: RoleDocument): RoleRecord {
    return {
      ...role.toObject(),
      _id: role._id.toString(),
      permissionIds: role.permissionIds.map(String),
    };
  }

  private rethrowDuplicate(error: unknown): never {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      throw new ConflictException('A role with this slug already exists');
    }
    throw error;
  }
}

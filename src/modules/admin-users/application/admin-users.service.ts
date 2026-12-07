import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hash } from 'bcrypt';
import type { RequestContext } from '../../../common/http/request-context';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { AdminUser } from '../domain/admin-user';
import { AdminUserRepository, AdminUserWrite } from './admin-user.repository';

export type PublicAdminUser = Omit<AdminUser, 'passwordHash'>;

export interface CreateAdminUserInput {
  email: string;
  password: string;
  name: string;
  status?: 'active' | 'banned';
  roleIds: string[];
  avatar?: string;
}

export interface UpdateAdminUserInput {
  email?: string;
  password?: string;
  name?: string;
  status?: 'active' | 'banned';
  roleIds?: string[];
  avatar?: string;
}

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly users: AdminUserRepository,
    private readonly audit: AuditLogRepository,
  ) {}

  async list(): Promise<PublicAdminUser[]> {
    const users = await this.users.list();
    return users.map((user) => this.toPublic(user));
  }

  async create(
    input: CreateAdminUserInput,
    actorId: string,
    context: RequestContext,
  ): Promise<PublicAdminUser> {
    await this.assertRoles(input.roleIds);
    const passwordHash = await hash(input.password, 12);
    try {
      const user = await this.users.create({
        email: input.email,
        passwordHash,
        name: input.name,
        avatar: input.avatar ?? '',
        status: input.status ?? 'active',
        roleIds: input.roleIds,
      });
      await this.audit.log({
        userId: actorId,
        action: 'user.create',
        resource: 'admin_user',
        resourceId: user._id,
        changes: { after: this.toPublic(user) },
        ...context,
      });
      return this.toPublic(user);
    } catch (error) {
      if (this.isDuplicate(error)) throw new ConflictException('Email đã tồn tại');
      throw error;
    }
  }

  async update(
    id: string,
    input: UpdateAdminUserInput,
    actorId: string,
    context: RequestContext,
  ): Promise<PublicAdminUser> {
    const before = await this.users.findById(id);
    if (!before) throw new NotFoundException('Không tìm thấy admin user');
    if (input.roleIds) await this.assertRoles(input.roleIds);
    const patch: Partial<AdminUserWrite> = {};
    if (input.email) patch.email = input.email;
    if (input.name) patch.name = input.name;
    if (input.status) patch.status = input.status;
    if (input.avatar !== undefined) patch.avatar = input.avatar;
    if (input.roleIds) patch.roleIds = input.roleIds;
    if (input.password) patch.passwordHash = await hash(input.password, 12);
    try {
      const user = await this.users.update(id, patch);
      if (!user) throw new NotFoundException('Không tìm thấy admin user');
      await this.audit.log({
        userId: actorId,
        action: 'user.update',
        resource: 'admin_user',
        resourceId: id,
        changes: { before: this.toPublic(before), after: this.toPublic(user) },
        ...context,
      });
      return this.toPublic(user);
    } catch (error) {
      if (this.isDuplicate(error)) throw new ConflictException('Email đã tồn tại');
      throw error;
    }
  }

  async remove(id: string, actorId: string, context: RequestContext): Promise<void> {
    if (id === actorId) throw new BadRequestException('Không thể xóa chính tài khoản đang đăng nhập');
    const before = await this.users.findById(id);
    if (!before) throw new NotFoundException('Không tìm thấy admin user');
    const deleted = await this.users.delete(id);
    if (!deleted) throw new NotFoundException('Không tìm thấy admin user');
    await this.audit.log({
      userId: actorId,
      action: 'user.delete',
      resource: 'admin_user',
      resourceId: id,
      changes: { before: this.toPublic(before), after: null },
      ...context,
    });
  }

  private async assertRoles(roleIds: string[]) {
    const count = await this.users.countRoles(roleIds);
    if (count !== roleIds.length) throw new BadRequestException('Có role không hợp lệ');
  }

  private toPublic(user: AdminUser): PublicAdminUser {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }

  private isDuplicate(error: unknown) {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
  }
}

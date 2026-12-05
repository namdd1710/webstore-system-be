import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdminUserRepository } from '../../admin-users/application/admin-user.repository';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import { RefreshTokenRepository } from '../../auth/application/refresh-token.repository';
import type { RequestContext } from '../../../common/http/request-context';
import type { CreateRole, PermissionRecord, RoleRecord, UpdateRole } from '../domain/role';
import { RbacRepository } from './rbac.repository';

@Injectable()
export class RbacService {
  constructor(
    private readonly rbac: RbacRepository,
    private readonly users: AdminUserRepository,
    private readonly tokens: RefreshTokenRepository,
    private readonly audit: AuditLogRepository,
  ) {}

  listPermissions() {
    return this.rbac.listPermissions();
  }

  async listRoles() {
    const [roles, permissions] = await Promise.all([
      this.rbac.listRoles(),
      this.rbac.listPermissions(),
    ]);
    return roles.map((role) => this.populate(role, permissions));
  }

  async getRole(id: string) {
    return this.populate(await this.requireRole(id), await this.rbac.listPermissions());
  }

  async resolveAccess(roleIds: string[]) {
    const [roles, permissions] = await Promise.all([
      this.rbac.findRolesByIds(roleIds),
      this.rbac.listPermissions(),
    ]);
    const permissionIds = new Set(roles.flatMap((role) => role.permissionIds));
    return {
      roles: [...new Set(roles.map((role) => role.slug))],
      permissions: [
        ...new Set(permissions.filter((p) => permissionIds.has(p._id)).map((p) => p.slug)),
      ],
    };
  }

  async createRole(input: CreateRole, actorId: string, context: RequestContext) {
    this.rejectReservedSlug(input.slug);
    await this.validatePermissions(input.permissionIds);
    const role = await this.rbac.createRole(input);
    await this.audit.log({
      userId: actorId,
      action: 'role.create',
      resource: 'role',
      resourceId: role._id,
      changes: { after: role },
      ...context,
    });
    return this.populate(role, await this.rbac.listPermissions());
  }

  async updateRole(id: string, input: UpdateRole, actorId: string, context: RequestContext) {
    const before = await this.requireRole(id);
    if (input.slug !== undefined && input.slug !== before.slug) {
      if (before.isSystem || before.slug === 'super_admin') {
        throw new BadRequestException('System role slugs cannot be changed');
      }
      this.rejectReservedSlug(input.slug);
    }
    if (input.permissionIds !== undefined) {
      if (before.slug === 'super_admin') {
        throw new BadRequestException('Cannot edit Super Admin permissions');
      }
      await this.validatePermissions(input.permissionIds);
    }
    const role = await this.rbac.updateRole(id, input);
    if (!role) throw new NotFoundException('Role not found');
    const permissionsChanged =
      input.permissionIds !== undefined &&
      [...before.permissionIds].sort().join(',') !== [...role.permissionIds].sort().join(',');
    if (permissionsChanged || before.slug !== role.slug) {
      await this.tokens.revokeForUsers(await this.users.findIdsByRole(id));
    }
    await this.audit.log({
      userId: actorId,
      action: permissionsChanged ? 'role.update_permissions' : 'role.update',
      resource: 'role',
      resourceId: id,
      changes: { before, after: role },
      ...context,
    });
    return this.populate(role, await this.rbac.listPermissions());
  }

  async deleteRole(id: string, actorId: string, context: RequestContext): Promise<void> {
    const before = await this.requireRole(id);
    if (before.isSystem || before.slug === 'super_admin') {
      throw new BadRequestException('System roles cannot be deleted');
    }
    if ((await this.users.findIdsByRole(id)).length) {
      throw new ConflictException('Unassign this role from admin users before deleting it');
    }
    if (!(await this.rbac.deleteRole(id))) throw new NotFoundException('Role not found');
    await this.audit.log({
      userId: actorId,
      action: 'role.delete',
      resource: 'role',
      resourceId: id,
      changes: { before },
      ...context,
    });
  }

  private async requireRole(id: string) {
    const role = await this.rbac.findRole(id);
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  private async validatePermissions(ids: string[]): Promise<void> {
    if (
      new Set(ids).size !== ids.length ||
      (await this.rbac.countPermissions(ids)) !== ids.length
    ) {
      throw new BadRequestException('One or more permissionIds are invalid or duplicated');
    }
  }

  private rejectReservedSlug(slug: string): void {
    if (['super_admin', 'admin', 'editor'].includes(slug)) {
      throw new BadRequestException('This role slug is reserved for the seed');
    }
  }

  private populate(role: RoleRecord, permissions: PermissionRecord[]) {
    const ids = new Set(role.permissionIds);
    return { ...role, permissionIds: permissions.filter((p) => ids.has(p._id)) };
  }
}

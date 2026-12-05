import type { Connection, Model } from 'mongoose';
import {
  AdminUser,
  AdminUserSchema,
} from '../../../admin-users/infrastructure/persistence/mongoose/schemas/admin-user.schema';
import {
  AuditLog,
  AuditLogSchema,
} from '../../../audit/infrastructure/persistence/mongoose/schemas/audit-log.schema';
import {
  RefreshToken,
  RefreshTokenSchema,
} from '../../../auth/infrastructure/persistence/mongoose/schemas/refresh-token.schema';
import type { SeedAdmin, SeedPermission, SeedRole, SeedStore } from '../../application/seed.store';
import { Permission, PermissionSchema } from '../persistence/mongoose/schemas/permission.schema';
import { Role, RoleSchema } from '../persistence/mongoose/schemas/role.schema';

export class MongooseSeedStore implements SeedStore {
  private readonly permissions: Model<Permission>;
  private readonly roles: Model<Role>;
  private readonly users: Model<AdminUser>;
  private readonly refreshTokens: Model<RefreshToken>;
  private readonly auditLogs: Model<AuditLog>;

  constructor(connection: Connection) {
    this.permissions = connection.model(Permission.name, PermissionSchema);
    this.roles = connection.model(Role.name, RoleSchema);
    this.users = connection.model(AdminUser.name, AdminUserSchema);
    this.refreshTokens = connection.model(RefreshToken.name, RefreshTokenSchema);
    this.auditLogs = connection.model(AuditLog.name, AuditLogSchema);
  }

  async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.permissions.createIndexes(),
      this.roles.createIndexes(),
      this.users.createIndexes(),
      this.refreshTokens.createIndexes(),
      this.auditLogs.createIndexes(),
    ]);
  }

  async upsertPermission(permission: SeedPermission): Promise<void> {
    await this.permissions
      .updateOne({ slug: permission.slug }, { $set: permission }, { upsert: true })
      .exec();
  }

  async listPermissions() {
    const permissions = await this.permissions.find({}, '_id slug').exec();
    return permissions.map((p) => ({ _id: p._id.toString(), slug: p.slug }));
  }

  async upsertRole(role: SeedRole): Promise<string> {
    const update =
      role.slug === 'super_admin'
        ? { $set: role }
        : {
            $set: { isSystem: true },
            $setOnInsert: {
              name: role.name,
              slug: role.slug,
              description: role.description,
              permissionIds: role.permissionIds,
            },
          };
    const saved = await this.roles
      .findOneAndUpdate({ slug: role.slug }, update, {
        upsert: true,
        new: true,
        runValidators: true,
      })
      .exec();
    return saved!._id.toString();
  }

  async hasSuperAdmin(roleId: string): Promise<boolean> {
    return Boolean(await this.users.exists({ roleIds: roleId }));
  }

  async insertAdminIfMissing(admin: SeedAdmin): Promise<boolean> {
    const result = await this.users
      .updateOne(
        { email: admin.email },
        {
          $setOnInsert: { ...admin, status: 'active' },
        },
        { upsert: true, runValidators: true },
      )
      .exec();
    return result.upsertedCount === 1;
  }
}

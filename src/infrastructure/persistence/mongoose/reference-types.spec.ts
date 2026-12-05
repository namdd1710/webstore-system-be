import 'reflect-metadata';
import { Mongoose, Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { AdminUserSchema } from '../../../modules/admin-users/infrastructure/persistence/mongoose/schemas/admin-user.schema';
import { AuditLogSchema } from '../../../modules/audit/infrastructure/persistence/mongoose/schemas/audit-log.schema';
import { RefreshTokenSchema } from '../../../modules/auth/infrastructure/persistence/mongoose/schemas/refresh-token.schema';
import { RoleSchema } from '../../../modules/rbac/infrastructure/persistence/mongoose/schemas/role.schema';

describe('MongoDB reference types', () => {
  const mongo = new Mongoose();
  const users = mongo.model('AdminUser', AdminUserSchema);
  const roles = mongo.model('Role', RoleSchema);
  const tokens = mongo.model('RefreshToken', RefreshTokenSchema);
  const logs = mongo.model('AuditLog', AuditLogSchema);
  const id = new Types.ObjectId().toString();

  it('stores role and permission references as BSON ObjectIds', () => {
    expect(new users({ roleIds: [id] }).roleIds[0]).toBeInstanceOf(Types.ObjectId);
    expect(new roles({ permissionIds: [id] }).permissionIds[0]).toBeInstanceOf(Types.ObjectId);
  });

  it('casts role membership and refresh revocation filters to match stored ObjectIds', () => {
    const memberQuery = users.find({ roleIds: id });
    const revokeQuery = tokens.updateMany(
      { userId: { $in: [id] }, revokedAt: null },
      { revokedAt: new Date() },
    );
    expect(memberQuery.cast(users).roleIds).toBeInstanceOf(Types.ObjectId);
    expect(revokeQuery.cast(tokens).userId.$in[0]).toBeInstanceOf(Types.ObjectId);
  });

  it('stores refresh-token and audit references as BSON ObjectIds', () => {
    expect(new tokens({ userId: id }).userId).toBeInstanceOf(Types.ObjectId);
    const entry = new logs({ userId: id, resourceId: id });
    expect(entry.userId).toBeInstanceOf(Types.ObjectId);
    expect(entry.resourceId).toBeInstanceOf(Types.ObjectId);
  });
});

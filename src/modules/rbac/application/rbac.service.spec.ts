import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AdminUserRepository } from '../../admin-users/application/admin-user.repository';
import type { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { RefreshTokenRepository } from '../../auth/application/refresh-token.repository';
import type { RoleRecord } from '../domain/role';
import type { RbacRepository } from './rbac.repository';
import { RbacService } from './rbac.service';

function setup(slug = 'editor', isSystem = true) {
  const role: RoleRecord = {
    _id: 'role',
    slug,
    name: 'Editor',
    description: '',
    permissionIds: ['read'],
    isSystem,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const rbac = {
    findRole: vi.fn(async () => role),
    countPermissions: vi.fn(async (ids: string[]) => ids.length),
    updateRole: vi.fn(async (_id, input) => ({ ...role, ...input })),
    listPermissions: vi.fn(async () => []),
    deleteRole: vi.fn(async () => true),
  };
  const users = { findIdsByRole: vi.fn(async () => ['affected-user']) };
  const tokens = { revokeForUsers: vi.fn() };
  const audit = { log: vi.fn() };
  const service = new RbacService(
    rbac as unknown as RbacRepository,
    users as unknown as AdminUserRepository,
    tokens as unknown as RefreshTokenRepository,
    audit as unknown as AuditLogRepository,
  );
  return { service, rbac, users, tokens, audit };
}

describe('RBAC role changes', () => {
  it('revokes affected users refresh tokens and audits permission changes', async () => {
    const { service, tokens, users, audit } = setup();
    await service.updateRole('role', { permissionIds: ['read', 'update'] }, 'actor', {});
    expect(users.findIdsByRole).toHaveBeenCalledWith('role');
    expect(tokens.revokeForUsers).toHaveBeenCalledWith(['affected-user']);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'role.update_permissions', userId: 'actor' }),
    );
  });
  it('preserves sessions when only a display name changes', async () => {
    const { service, tokens } = setup();
    await service.updateRole('role', { name: 'Content editor' }, 'actor', {});
    expect(tokens.revokeForUsers).not.toHaveBeenCalled();
  });
  it('blocks Super Admin permission changes and system role deletion', async () => {
    const { service, rbac } = setup('super_admin');
    await expect(service.updateRole('role', { permissionIds: [] }, 'actor', {})).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.deleteRole('role', 'actor', {})).rejects.toThrow(BadRequestException);
    expect(rbac.updateRole).not.toHaveBeenCalled();
    expect(rbac.deleteRole).not.toHaveBeenCalled();
  });
  it('blocks renaming a custom role to super_admin', async () => {
    const { service, rbac } = setup('support', false);
    await expect(service.updateRole('role', { slug: 'super_admin' }, 'actor', {})).rejects.toThrow(
      BadRequestException,
    );
    expect(rbac.updateRole).not.toHaveBeenCalled();
  });
  it('rejects unknown and duplicate permission IDs before changing the role', async () => {
    const { service, rbac } = setup();
    rbac.countPermissions.mockResolvedValue(0);
    await expect(
      service.updateRole('role', { permissionIds: ['missing'] }, 'actor', {}),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.updateRole('role', { permissionIds: ['read', 'read'] }, 'actor', {}),
    ).rejects.toThrow(BadRequestException);
    expect(rbac.updateRole).not.toHaveBeenCalled();
  });
});

import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { AdminUser } from '../domain/admin-user';
import type { AdminUserRepository } from './admin-user.repository';
import { AdminUsersService } from './admin-users.service';

function user(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    _id: '507f1f77bcf86cd799439011',
    email: 'editor@webstore.local',
    passwordHash: 'hash',
    name: 'Editor',
    avatar: '',
    status: 'active',
    roleIds: ['507f1f77bcf86cd799439012'],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function setup() {
  const users = {
    list: vi.fn(async () => [user()]),
    create: vi.fn(async (input) => user({ ...input, passwordHash: 'stored' })),
    update: vi.fn(async () => user({ name: 'Updated' })),
    delete: vi.fn(async () => true),
    findById: vi.fn(async () => user()),
    countRoles: vi.fn(async () => 1),
  };
  const audit = { log: vi.fn(async () => undefined) };
  const service = new AdminUsersService(
    users as unknown as AdminUserRepository,
    audit as unknown as AuditLogRepository,
  );
  return { service, users, audit };
}

describe('admin users', () => {
  it('omits the password hash from the list', async () => {
    const { service } = setup();
    const [listed] = await service.list();
    expect(listed).not.toHaveProperty('passwordHash');
    expect(listed.email).toBe('editor@webstore.local');
  });

  it('rejects unknown roles before creating a user', async () => {
    const { service, users } = setup();
    users.countRoles.mockResolvedValue(0);
    await expect(
      service.create(
        {
          email: 'new@webstore.local',
          password: 'long-enough-password',
          name: 'New',
          roleIds: ['507f1f77bcf86cd799439099'],
        },
        'actor',
        {},
      ),
    ).rejects.toThrow(BadRequestException);
    expect(users.create).not.toHaveBeenCalled();
  });

  it('maps a duplicate email to a conflict', async () => {
    const { service, users } = setup();
    users.create.mockRejectedValue({ code: 11000 });
    await expect(
      service.create(
        {
          email: 'editor@webstore.local',
          password: 'long-enough-password',
          name: 'Editor',
          roleIds: ['507f1f77bcf86cd799439012'],
        },
        'actor',
        {},
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('refuses to delete the signed-in account', async () => {
    const { service } = setup();
    await expect(service.remove(user()._id, user()._id, {})).rejects.toThrow(BadRequestException);
  });
});

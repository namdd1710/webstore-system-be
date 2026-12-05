import { describe, expect, it, vi } from 'vitest';
import { seed } from './seed';
import type { SeedAdmin, SeedPermission, SeedRole, SeedStore } from './seed.store';
import { PERMISSION_SEED } from '../infrastructure/seed/permissions.seed';

class MemorySeedStore implements SeedStore {
  permissions = new Map<string, SeedPermission & { _id: string }>();
  roles = new Map<string, SeedRole & { _id: string }>();
  users = new Map<string, SeedAdmin>();

  async upsertPermission(permission: SeedPermission) {
    this.permissions.set(permission.slug, {
      ...permission,
      _id: this.permissions.get(permission.slug)?._id ?? `p-${permission.slug}`,
    });
  }
  async listPermissions() {
    return [...this.permissions.values()];
  }
  async upsertRole(role: SeedRole) {
    const existing = this.roles.get(role.slug);
    const saved =
      role.slug === 'super_admin' || !existing
        ? { ...role, _id: existing?._id ?? `r-${role.slug}` }
        : existing;
    this.roles.set(role.slug, saved);
    return saved._id;
  }
  async hasSuperAdmin(roleId: string) {
    return [...this.users.values()].some((user) => user.roleIds.includes(roleId));
  }
  async insertAdminIfMissing(admin: SeedAdmin) {
    if (this.users.has(admin.email)) return false;
    this.users.set(admin.email, { ...admin });
    return true;
  }
}

describe('bootstrap seed', () => {
  const options = () => ({
    email: 'admin@example.com',
    name: 'Super Admin',
    password: 'unique-test-password',
    hashPassword: vi.fn(async (value: string) => `hash:${value}`),
  });

  it('can run twice without duplicate permissions, roles, users, or changed credentials', async () => {
    const store = new MemorySeedStore();
    const config = options();
    expect((await seed(store, PERMISSION_SEED, config)).adminCreated).toBe(true);
    const first = structuredClone({
      permissions: [...store.permissions],
      roles: [...store.roles],
      users: [...store.users],
    });
    expect(
      (await seed(store, PERMISSION_SEED, { ...config, password: 'different-second-password' }))
        .adminCreated,
    ).toBe(false);
    expect({
      permissions: [...store.permissions],
      roles: [...store.roles],
      users: [...store.users],
    }).toEqual(first);
    expect(store.permissions.size).toBe(20);
    expect(store.roles.size).toBe(3);
    expect(store.users.size).toBe(1);
    expect(config.hashPassword).toHaveBeenCalledTimes(1);
  });

  it('seeds exactly the brief role grants and keeps existing customized grants on rerun', async () => {
    const store = new MemorySeedStore();
    await seed(store, PERMISSION_SEED, options());
    expect(store.roles.get('super_admin')?.permissionIds).toHaveLength(20);
    expect(store.roles.get('admin')?.permissionIds).toHaveLength(18);
    expect(store.roles.get('admin')?.permissionIds).not.toContain('p-role:manage');
    expect(store.roles.get('admin')?.permissionIds).not.toContain('p-setting:manage');
    expect(store.roles.get('editor')?.permissionIds).toEqual([
      'p-theme:read',
      'p-theme:create',
      'p-theme:update',
      'p-theme:publish',
      'p-category:manage',
      'p-media:manage',
      'p-order_request:read',
      'p-dashboard:read',
    ]);
    store.roles.get('editor')!.permissionIds = ['p-theme:read'];
    await seed(store, PERMISSION_SEED, options());
    expect(store.roles.get('editor')?.permissionIds).toEqual(['p-theme:read']);
  });

  it('does not grant super admin privileges to an existing account with the seed email', async () => {
    const store = new MemorySeedStore();
    store.users.set('admin@example.com', {
      email: 'admin@example.com',
      name: 'Existing',
      passwordHash: 'existing-hash',
      roleIds: [],
    });
    await expect(seed(store, PERMISSION_SEED, options())).rejects.toThrow(
      'existing non-super-admin account',
    );
    expect(store.users.get('admin@example.com')?.roleIds).toEqual([]);
    expect(store.users.get('admin@example.com')?.passwordHash).toBe('existing-hash');
  });
});

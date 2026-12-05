import type { SeedPermission, SeedStore } from './seed.store';

export interface SeedOptions {
  email: string;
  name: string;
  password: string;
  hashPassword: (password: string) => Promise<string>;
}

// The store controls upsert semantics; existing admin/editor assignments must survive reruns.
export async function seed(store: SeedStore, permissions: SeedPermission[], options: SeedOptions) {
  for (const permission of permissions) await store.upsertPermission(permission);
  const all = await store.listPermissions();
  const bySlug = new Map(all.map((permission) => [permission.slug, permission._id]));
  const superAdminId = await store.upsertRole({
    slug: 'super_admin',
    name: 'Super Admin',
    description: 'Toàn quyền hệ thống',
    permissionIds: all.map((permission) => permission._id),
    isSystem: true,
  });
  await store.upsertRole({
    slug: 'admin',
    name: 'Admin',
    description: 'Quản trị viên, không quản lý role & setting hệ thống',
    permissionIds: all
      .filter((p) => !['role:manage', 'setting:manage'].includes(p.slug))
      .map((p) => p._id),
    isSystem: true,
  });
  const editorSlugs = [
    'theme:read',
    'theme:create',
    'theme:update',
    'theme:publish',
    'category:manage',
    'media:manage',
    'order_request:read',
    'dashboard:read',
  ];
  await store.upsertRole({
    slug: 'editor',
    name: 'Editor',
    description: 'Biên tập nội dung giao diện',
    permissionIds: editorSlugs.map((slug) => {
      const id = bySlug.get(slug);
      if (!id) throw new Error(`Missing seeded permission: ${slug}`);
      return id;
    }),
    isSystem: true,
  });
  if (await store.hasSuperAdmin(superAdminId)) {
    return { adminCreated: false, email: options.email };
  }
  const adminCreated = await store.insertAdminIfMissing({
    email: options.email,
    name: options.name,
    passwordHash: await options.hashPassword(options.password),
    roleIds: [superAdminId],
  });
  if (!adminCreated && !(await store.hasSuperAdmin(superAdminId))) {
    throw new Error(
      'SEED_ADMIN_EMAIL belongs to an existing non-super-admin account; choose another email',
    );
  }
  return { adminCreated, email: options.email };
}

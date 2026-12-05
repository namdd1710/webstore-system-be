export interface SeedPermission {
  slug: string;
  name: string;
  group: string;
  order: number;
  isSystem: boolean;
}

export interface SeedRole {
  slug: string;
  name: string;
  description: string;
  permissionIds: string[];
  isSystem: boolean;
}

export interface SeedAdmin {
  email: string;
  name: string;
  passwordHash: string;
  roleIds: string[];
}

export interface SeedStore {
  upsertPermission(permission: SeedPermission): Promise<void>;
  listPermissions(): Promise<{ _id: string; slug: string }[]>;
  upsertRole(role: SeedRole): Promise<string>;
  hasSuperAdmin(roleId: string): Promise<boolean>;
  insertAdminIfMissing(admin: SeedAdmin): Promise<boolean>;
}

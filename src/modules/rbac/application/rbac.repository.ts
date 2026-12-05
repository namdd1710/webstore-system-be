import type { CreateRole, PermissionRecord, RoleRecord, UpdateRole } from '../domain/role';

export abstract class RbacRepository {
  abstract listPermissions(): Promise<PermissionRecord[]>;
  abstract countPermissions(ids: string[]): Promise<number>;
  abstract listRoles(): Promise<RoleRecord[]>;
  abstract findRole(id: string): Promise<RoleRecord | null>;
  abstract findRolesByIds(ids: string[]): Promise<RoleRecord[]>;
  abstract createRole(input: CreateRole): Promise<RoleRecord>;
  abstract updateRole(id: string, input: UpdateRole): Promise<RoleRecord | null>;
  abstract deleteRole(id: string): Promise<boolean>;
}

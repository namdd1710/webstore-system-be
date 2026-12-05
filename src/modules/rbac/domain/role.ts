export interface PermissionRecord {
  _id: string;
  slug: string;
  name: string;
  group: string;
  description: string;
  isSystem: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoleRecord {
  _id: string;
  name: string;
  slug: string;
  description: string;
  permissionIds: string[];
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateRole {
  name: string;
  slug: string;
  description?: string;
  permissionIds: string[];
}

export type UpdateRole = Partial<CreateRole>;

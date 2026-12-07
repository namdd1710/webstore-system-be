import type { AdminUser } from '../domain/admin-user';

export interface AdminUserWrite {
  email: string;
  passwordHash: string;
  name: string;
  avatar?: string;
  status: 'active' | 'banned';
  roleIds: string[];
}

export abstract class AdminUserRepository {
  abstract findByEmail(email: string): Promise<AdminUser | null>;
  abstract findById(id: string): Promise<AdminUser | null>;
  abstract recordLogin(id: string, at: Date): Promise<void>;
  abstract findIdsByRole(roleId: string): Promise<string[]>;
  abstract list(): Promise<AdminUser[]>;
  abstract create(input: AdminUserWrite): Promise<AdminUser>;
  abstract update(id: string, input: Partial<AdminUserWrite>): Promise<AdminUser | null>;
  abstract delete(id: string): Promise<boolean>;
  abstract countRoles(roleIds: string[]): Promise<number>;
}

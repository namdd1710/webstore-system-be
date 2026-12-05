import type { AdminUser } from '../domain/admin-user';

export abstract class AdminUserRepository {
  abstract findByEmail(email: string): Promise<AdminUser | null>;
  abstract findById(id: string): Promise<AdminUser | null>;
  abstract recordLogin(id: string, at: Date): Promise<void>;
  abstract findIdsByRole(roleId: string): Promise<string[]>;
}

export interface AdminUser {
  _id: string;
  email: string;
  passwordHash?: string;
  name: string;
  avatar: string;
  status: 'active' | 'banned';
  roleIds: string[];
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

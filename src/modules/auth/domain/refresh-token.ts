export interface RefreshTokenRecord {
  userId: string;
  tokenHash: string;
  device?: string;
  ip?: string;
  userAgent?: string;
  expiresAt: Date;
}

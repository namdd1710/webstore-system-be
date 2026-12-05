import type { RefreshTokenRecord } from '../domain/refresh-token';

export abstract class RefreshTokenRepository {
  abstract create(token: RefreshTokenRecord): Promise<void>;
  abstract consume(tokenHash: string, userId: string, at: Date): Promise<boolean>;
  abstract revoke(tokenHash: string, userId: string): Promise<void>;
  abstract revokeForUsers(userIds: string[]): Promise<void>;
}

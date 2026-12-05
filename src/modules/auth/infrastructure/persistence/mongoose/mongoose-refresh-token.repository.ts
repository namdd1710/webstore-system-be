import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RefreshTokenRepository } from '../../../application/refresh-token.repository';
import type { RefreshTokenRecord } from '../../../domain/refresh-token';
import { RefreshToken } from './schemas/refresh-token.schema';

@Injectable()
export class MongooseRefreshTokenRepository extends RefreshTokenRepository {
  constructor(@InjectModel(RefreshToken.name) private readonly tokens: Model<RefreshToken>) {
    super();
  }

  async create(token: RefreshTokenRecord): Promise<void> {
    await this.tokens.create(token);
  }

  async consume(tokenHash: string, userId: string, at: Date): Promise<boolean> {
    const result = await this.tokens
      .updateOne(
        { tokenHash, userId, revokedAt: null, expiresAt: { $gt: at } },
        { $set: { revokedAt: at } },
      )
      .exec();
    return result.modifiedCount === 1;
  }

  async revoke(tokenHash: string, userId: string): Promise<void> {
    await this.tokens
      .updateOne({ tokenHash, userId, revokedAt: null }, { $set: { revokedAt: new Date() } })
      .exec();
  }

  async revokeForUsers(userIds: string[]): Promise<void> {
    if (!userIds.length) return;
    await this.tokens
      .updateMany(
        { userId: { $in: userIds }, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      )
      .exec();
  }
}

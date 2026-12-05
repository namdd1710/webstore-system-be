import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RefreshTokenRepository } from './application/refresh-token.repository';
import { MongooseRefreshTokenRepository } from './infrastructure/persistence/mongoose/mongoose-refresh-token.repository';
import {
  RefreshToken,
  RefreshTokenSchema,
} from './infrastructure/persistence/mongoose/schemas/refresh-token.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: RefreshToken.name, schema: RefreshTokenSchema }])],
  providers: [{ provide: RefreshTokenRepository, useClass: MongooseRefreshTokenRepository }],
  exports: [RefreshTokenRepository],
})
export class RefreshTokensModule {}

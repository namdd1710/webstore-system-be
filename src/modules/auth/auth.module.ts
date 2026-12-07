import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtGuard } from '../../common/guards/jwt.guard';
import { RateLimitModule } from '../../common/rate-limit/rate-limit.module';
import { AdminUsersModule } from '../admin-users/admin-users.module';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { AuthService } from './application/auth.service';
import { ACCESS_TTL_SECONDS, authConfig } from './infrastructure/auth.config';
import { JwtStrategy } from './infrastructure/jwt.strategy';
import { AdminMeController, AuthController } from './presentation/http/auth.controller';
import { RefreshTokensModule } from './refresh-tokens.module';

@Module({
  imports: [
    AdminUsersModule,
    AuditModule,
    RbacModule,
    RefreshTokensModule,
    RateLimitModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: authConfig(config).accessSecret,
        signOptions: { expiresIn: ACCESS_TTL_SECONDS, algorithm: 'HS256' },
      }),
    }),
  ],
  controllers: [AuthController, AdminMeController],
  providers: [AuthService, JwtStrategy, JwtGuard],
  exports: [JwtGuard],
})
export class AuthModule {}

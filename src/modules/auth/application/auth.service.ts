import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { createHash, randomUUID } from 'node:crypto';
import type { RequestContext } from '../../../common/http/request-context';
import { AdminUserRepository } from '../../admin-users/application/admin-user.repository';
import type { AdminUser } from '../../admin-users/domain/admin-user';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import { RbacService } from '../../rbac/application/rbac.service';
import type { RefreshPayload } from '../domain/jwt-payload';
import { ACCESS_TTL_SECONDS, authConfig, REFRESH_TTL_SECONDS } from '../infrastructure/auth.config';
import { RefreshTokenRepository } from './refresh-token.repository';

@Injectable()
export class AuthService {
  private readonly dummyHash = hash('webstore-invalid-account-password', 12);
  private readonly secrets: ReturnType<typeof authConfig>;

  constructor(
    private readonly users: AdminUserRepository,
    private readonly tokens: RefreshTokenRepository,
    private readonly rbac: RbacService,
    private readonly audit: AuditLogRepository,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.secrets = authConfig(config);
  }

  async login(email: string, password: string, context: RequestContext) {
    const user = await this.users.findByEmail(email.trim().toLowerCase());
    const valid = await compare(password, user?.passwordHash ?? (await this.dummyHash));
    if (!valid || !user || user.status !== 'active' || Buffer.byteLength(password, 'utf8') > 72) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const at = new Date();
    await this.users.recordLogin(user._id, at);
    user.lastLoginAt = at;
    await this.audit.log({
      userId: user._id,
      action: 'auth.login',
      resource: 'admin_user',
      resourceId: user._id,
      ...context,
    });
    return this.issueSession(user, context);
  }

  async refresh(rawToken: string | undefined, context: RequestContext) {
    if (!rawToken) throw new UnauthorizedException('Refresh cookie required');
    const payload = await this.verifyRefresh(rawToken);
    const consumed = await this.tokens.consume(this.tokenHash(rawToken), payload.sub, new Date());
    if (!consumed) throw new UnauthorizedException('Refresh token expired or revoked');
    const user = await this.users.findById(payload.sub);
    if (!user || user.status !== 'active')
      throw new UnauthorizedException('Admin account unavailable');
    await this.audit.log({
      userId: user._id,
      action: 'auth.refresh',
      resource: 'admin_user',
      resourceId: user._id,
      ...context,
    });
    return this.issueSession(user, context);
  }

  async logout(
    userId: string,
    rawToken: string | undefined,
    context: RequestContext,
  ): Promise<void> {
    if (rawToken) await this.tokens.revoke(this.tokenHash(rawToken), userId);
    await this.audit.log({
      userId,
      action: 'auth.logout',
      resource: 'admin_user',
      resourceId: userId,
      ...context,
    });
  }

  async me(userId: string) {
    const user = await this.users.findById(userId);
    if (!user || user.status !== 'active')
      throw new UnauthorizedException('Admin account unavailable');
    return this.publicUser(user, await this.rbac.resolveAccess(user.roleIds));
  }

  private async issueSession(user: AdminUser, context: RequestContext) {
    const access = await this.rbac.resolveAccess(user.roleIds);
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: user._id, email: user.email, ...access, jti: randomUUID(), tokenType: 'access' },
        { secret: this.secrets.accessSecret, expiresIn: ACCESS_TTL_SECONDS, algorithm: 'HS256' },
      ),
      this.jwt.signAsync(
        { sub: user._id, jti: randomUUID(), tokenType: 'refresh' },
        { secret: this.secrets.refreshSecret, expiresIn: REFRESH_TTL_SECONDS, algorithm: 'HS256' },
      ),
    ]);
    await this.tokens.create({
      userId: user._id,
      tokenHash: this.tokenHash(refreshToken),
      device: context.userAgent?.slice(0, 128),
      ip: context.ipAddress,
      userAgent: context.userAgent,
      expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
    });
    return {
      refreshToken,
      response: {
        accessToken,
        tokenType: 'Bearer',
        expiresIn: ACCESS_TTL_SECONDS,
        user: this.publicUser(user, access),
      },
    };
  }

  private publicUser(user: AdminUser, access: { roles: string[]; permissions: string[] }) {
    const { passwordHash: _passwordHash, ...profile } = user;
    return { ...profile, ...access };
  }

  private tokenHash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async verifyRefresh(token: string): Promise<RefreshPayload> {
    try {
      const payload = await this.jwt.verifyAsync<RefreshPayload>(token, {
        secret: this.secrets.refreshSecret,
        algorithms: ['HS256'],
      });
      if (
        payload.tokenType !== 'refresh' ||
        !/^[a-f\d]{24}$/i.test(payload.sub) ||
        typeof payload.jti !== 'string' ||
        typeof payload.exp !== 'number'
      )
        throw new Error('Invalid claims');
      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
}

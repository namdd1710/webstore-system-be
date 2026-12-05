import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthenticatedAdmin } from '../../../common/decorators/current-user.decorator';
import type { AccessPayload } from '../domain/jwt-payload';
import { authConfig } from './auth.config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: authConfig(config).accessSecret,
      algorithms: ['HS256'],
      ignoreExpiration: false,
    });
  }

  validate(payload: AccessPayload): AuthenticatedAdmin {
    if (
      payload.tokenType !== 'access' ||
      !/^[a-f\d]{24}$/i.test(payload.sub) ||
      typeof payload.email !== 'string' ||
      typeof payload.jti !== 'string' ||
      typeof payload.exp !== 'number' ||
      !Array.isArray(payload.roles) ||
      !Array.isArray(payload.permissions) ||
      ![...payload.roles, ...payload.permissions].every((value) => typeof value === 'string')
    ) {
      throw new UnauthorizedException('Invalid access token');
    }
    return {
      id: payload.sub,
      email: payload.email,
      roles: payload.roles,
      permissions: payload.permissions,
    };
  }
}

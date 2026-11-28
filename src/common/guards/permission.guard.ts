import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRED_PERMISSIONS } from '../decorators/require-permissions.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const user = context.switchToHttp().getRequest().user as
      | { permissions?: string[]; isSuperAdmin?: boolean }
      | undefined;
    if (user?.isSuperAdmin) return true;

    const granted = new Set(user?.permissions ?? []);
    if (required.every((slug) => granted.has(slug))) return true;
    throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này.');
  }
}

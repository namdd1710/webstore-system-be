import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRED_PERMISSIONS } from '../../../../common/decorators/require-permissions.decorator';
import { AuthorizePermissionsUseCase } from '../../application/use-cases/authorize-permissions.use-case';
import { PermissionPrincipal } from '../../domain/permission-policy';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authorizePermissions: AuthorizePermissionsUseCase,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const principal = context.switchToHttp().getRequest().user as
      | PermissionPrincipal
      | undefined;
    if (this.authorizePermissions.execute(principal, required)) return true;

    throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này.');
  }
}

import {
  hasRequiredPermissions,
  PermissionPrincipal,
} from '../../domain/permission-policy';

export class AuthorizePermissionsUseCase {
  execute(principal: PermissionPrincipal | undefined, required: readonly string[]): boolean {
    return hasRequiredPermissions(principal, required);
  }
}

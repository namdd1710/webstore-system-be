export interface PermissionPrincipal {
  permissions?: readonly string[];
  roles?: readonly string[];
}

export function hasRequiredPermissions(
  principal: PermissionPrincipal | undefined,
  required: readonly string[],
): boolean {
  if (required.length === 0) return true;
  if (principal?.roles?.includes('super_admin')) return true;

  const granted = new Set(principal?.permissions ?? []);
  return required.every((slug) => granted.has(slug));
}

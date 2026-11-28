import { SetMetadata } from '@nestjs/common';

export const REQUIRED_PERMISSIONS = 'requiredPermissions';
export const RequirePermissions = (...slugs: string[]) =>
  SetMetadata(REQUIRED_PERMISSIONS, slugs);

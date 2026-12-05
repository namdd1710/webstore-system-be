import 'reflect-metadata';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { RequirePermissions } from '../../../../common/decorators/require-permissions.decorator';
import { AuthorizePermissionsUseCase } from '../../application/use-cases/authorize-permissions.use-case';
import type { PermissionPrincipal } from '../../domain/permission-policy';
import { PermissionGuard } from './permission.guard';

function context(principal?: PermissionPrincipal, override?: string[]) {
  class Controller {
    handler() {}
  }
  RequirePermissions('theme:read', 'theme:update')(Controller);
  if (override)
    RequirePermissions(...override)(
      Controller.prototype,
      'handler',
      Object.getOwnPropertyDescriptor(Controller.prototype, 'handler')!,
    );
  return {
    getHandler: () => Controller.prototype.handler,
    getClass: () => Controller,
    switchToHttp: () => ({ getRequest: () => ({ user: principal }) }),
  } as unknown as ExecutionContext;
}

describe('PermissionGuard', () => {
  const guard = new PermissionGuard(new Reflector(), new AuthorizePermissionsUseCase());

  it('bypasses permission checks for the super_admin role in the JWT payload', () => {
    expect(guard.canActivate(context({ roles: ['super_admin'], permissions: [] }))).toBe(true);
  });
  it('allows users holding all required permission slugs', () => {
    expect(
      guard.canActivate(
        context({ roles: ['editor'], permissions: ['theme:read', 'theme:update'] }),
      ),
    ).toBe(true);
  });
  it('throws Forbidden when any required permission is missing', () => {
    expect(() =>
      guard.canActivate(context({ roles: ['admin'], permissions: ['theme:read'] })),
    ).toThrow(ForbiddenException);
  });
  it('throws Forbidden for a missing principal', () => {
    expect(() => guard.canActivate(context())).toThrow(ForbiddenException);
  });
  it('uses handler metadata before class metadata', () => {
    expect(guard.canActivate(context({ permissions: ['theme:read'] }, ['theme:read']))).toBe(true);
    expect(guard.canActivate(context(undefined, []))).toBe(true);
  });
});

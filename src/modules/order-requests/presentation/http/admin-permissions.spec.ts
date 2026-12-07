import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { REQUIRED_PERMISSIONS } from '../../../../common/decorators/require-permissions.decorator';
import { JwtGuard } from '../../../../common/guards/jwt.guard';
import { PermissionGuard } from '../../../../common/guards/permission.guard';
import { AuditController } from '../../../audit/presentation/http/audit.controller';
import { AdminContactRequestsController } from '../../../contact-requests/presentation/http/contact-requests.controller';
import { DashboardController } from '../../../dashboard/presentation/http/dashboard.controller';
import { AdminSettingsController } from '../../../settings/presentation/http/settings.controller';
import { AdminOrderRequestsController } from './order-requests.controller';

describe('lead and administration permissions', () => {
  const reflector = new Reflector();

  it('requires JWT and permission guards on every new admin controller', () => {
    for (const controller of [
      AdminOrderRequestsController,
      AdminContactRequestsController,
      AdminSettingsController,
      AuditController,
      DashboardController,
    ]) {
      expect(reflector.get(GUARDS_METADATA, controller)).toEqual([JwtGuard, PermissionGuard]);
    }
  });

  it('uses the exact brief permission slugs for each lead action', () => {
    const cases = [
      [AdminOrderRequestsController, 'list', 'order_request:read'],
      [AdminOrderRequestsController, 'get', 'order_request:read'],
      [AdminOrderRequestsController, 'update', 'order_request:update'],
      [AdminOrderRequestsController, 'remove', 'order_request:delete'],
      [AdminContactRequestsController, 'list', 'contact_request:read'],
      [AdminContactRequestsController, 'get', 'contact_request:read'],
      [AdminContactRequestsController, 'update', 'contact_request:update'],
    ] as const;
    for (const [controller, method, slug] of cases) {
      expect(reflector.get(REQUIRED_PERMISSIONS, controller.prototype[method])).toEqual([slug]);
    }
    expect(reflector.get(REQUIRED_PERMISSIONS, AdminSettingsController)).toEqual([
      'setting:manage',
    ]);
    expect(reflector.get(REQUIRED_PERMISSIONS, AuditController)).toEqual(['audit:read']);
    expect(reflector.get(REQUIRED_PERMISSIONS, DashboardController)).toEqual(['dashboard:read']);
  });
});

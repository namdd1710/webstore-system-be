import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { REQUIRED_PERMISSIONS } from '../../../../common/decorators/require-permissions.decorator';
import { JwtGuard } from '../../../../common/guards/jwt.guard';
import { PermissionGuard } from '../../../../common/guards/permission.guard';
import { AdminCategoriesController } from '../../../categories/presentation/http/categories.controller';
import { MediaController } from '../../../media/presentation/http/media.controller';
import { AdminThemesController } from './themes.controller';

describe('Catalog route permissions', () => {
  const reflector = new Reflector();

  it('requires both JWT and permission guards for every admin catalog controller', () => {
    for (const controller of [AdminThemesController, AdminCategoriesController, MediaController]) {
      expect(reflector.get(GUARDS_METADATA, controller)).toEqual([JwtGuard, PermissionGuard]);
    }
  });

  it('uses the exact theme permission slug for each admin action', () => {
    for (const [method, slug] of Object.entries({
      list: 'theme:read',
      detail: 'theme:read',
      create: 'theme:create',
      update: 'theme:update',
      remove: 'theme:delete',
      publish: 'theme:publish',
    })) {
      expect(reflector.get(REQUIRED_PERMISSIONS, AdminThemesController.prototype[method])).toEqual([
        slug,
      ]);
    }
  });

  it('restricts categories and media to their management permissions', () => {
    expect(reflector.get(REQUIRED_PERMISSIONS, AdminCategoriesController)).toEqual([
      'category:manage',
    ]);
    expect(reflector.get(REQUIRED_PERMISSIONS, MediaController)).toEqual(['media:manage']);
  });
});

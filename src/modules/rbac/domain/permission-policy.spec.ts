import { describe, expect, it } from 'vitest';
import { hasRequiredPermissions } from './permission-policy';

describe('hasRequiredPermissions', () => {
  it('allows access when no permission is required', () => {
    expect(hasRequiredPermissions(undefined, [])).toBe(true);
  });

  it('requires every requested permission', () => {
    expect(
      hasRequiredPermissions({ permissions: ['theme:read'] }, ['theme:read', 'theme:update']),
    ).toBe(false);
    expect(
      hasRequiredPermissions(
        { permissions: ['theme:read', 'theme:update'] },
        ['theme:read', 'theme:update'],
      ),
    ).toBe(true);
  });

  it('allows a super admin to bypass permission slugs', () => {
    expect(hasRequiredPermissions({ roles: ['super_admin'] }, ['role:manage'])).toBe(true);
  });
});

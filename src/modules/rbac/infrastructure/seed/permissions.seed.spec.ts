import { describe, expect, it } from 'vitest';
import { PERMISSION_SEED } from './permissions.seed';

describe('permission seed', () => {
  it('keeps permission slugs unique and system-managed', () => {
    const slugs = PERMISSION_SEED.map(({ slug }) => slug);

    expect(new Set(slugs).size).toBe(slugs.length);
    expect(PERMISSION_SEED.every(({ isSystem }) => isSystem)).toBe(true);
  });

  it('includes the permissions required by catalog and lead workflows', () => {
    const slugs = new Set(PERMISSION_SEED.map(({ slug }) => slug));

    expect(slugs.has('theme:publish')).toBe(true);
    expect(slugs.has('order_request:read')).toBe(true);
    expect(slugs.has('role:manage')).toBe(true);
    expect(slugs.has('audit:read')).toBe(true);
  });
});

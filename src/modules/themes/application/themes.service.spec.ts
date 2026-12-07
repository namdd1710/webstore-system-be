import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { ThemeRecord } from '../domain/theme';
import type { ThemeRepository } from './theme.repository';
import { ThemesService } from './themes.service';

function setup() {
  const draft = {
    _id: 'theme',
    name: 'Theme',
    slug: 'theme',
    status: 'draft',
    deletedAt: null,
  } as ThemeRecord;
  const themes = {
    findById: vi.fn(async () => draft),
    findPublicBySlug: vi.fn(async () => null),
    publish: vi.fn(async (_id, _actor, date) => ({
      ...draft,
      status: 'published',
      publishedAt: date,
    })),
    softDelete: vi.fn(async (_id, _actor, date) => ({ ...draft, deletedAt: date })),
  };
  const audit = { log: vi.fn() };
  const service = new ThemesService(
    themes as unknown as ThemeRepository,
    audit as unknown as AuditLogRepository,
  );
  return { themes, service, audit };
}

describe('Theme lifecycle', () => {
  it('publishes a draft, records actor and publication time, and audits the transition', async () => {
    const { service, themes, audit } = setup();
    const theme = await service.publish('theme', 'actor', { ipAddress: '127.0.0.1' });
    expect(theme.status).toBe('published');
    expect(themes.publish).toHaveBeenCalledWith('theme', 'actor', expect.any(Date));
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'actor',
        action: 'theme.publish',
        ipAddress: '127.0.0.1',
        changes: {
          before: expect.objectContaining({ status: 'draft' }),
          after: expect.objectContaining({ status: 'published' }),
        },
      }),
    );
  });

  it('rejects publishing a missing or soft-deleted theme before mutation', async () => {
    const { service, themes, audit } = setup();
    themes.findById.mockResolvedValue(null as never);
    await expect(service.publish('deleted', 'actor', {})).rejects.toThrow(NotFoundException);
    expect(themes.publish).not.toHaveBeenCalled();
    expect(audit.log).not.toHaveBeenCalled();
  });

  it('records a soft delete instead of removing the document', async () => {
    const { service, themes, audit } = setup();
    await service.remove('theme', 'actor', {});
    expect(themes.softDelete).toHaveBeenCalledWith('theme', 'actor', expect.any(Date));
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'theme.delete' }));
  });

  it('returns 404 for a slug hidden from the public catalog', async () => {
    const { service } = setup();
    await expect(service.getPublic('draft')).rejects.toThrow(NotFoundException);
  });

  it('keeps an already published theme publication date on repeated publishing', async () => {
    const { service, themes } = setup();
    const publishedAt = new Date('2026-01-01');
    themes.findById.mockResolvedValue({
      _id: 'theme',
      status: 'published',
      publishedAt,
    } as ThemeRecord);
    expect((await service.publish('theme', 'actor', {})).publishedAt).toEqual(publishedAt);
    expect(themes.publish).not.toHaveBeenCalled();
  });

  it('rejects reversed price ranges and attempts to publish through normal writes', async () => {
    const { service } = setup();
    expect(() => service.listPublic({ minPrice: 100, maxPrice: 10 })).toThrow(BadRequestException);
    await expect(service.create({ status: 'published' }, 'actor', {})).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.update('theme', { status: 'published' }, 'actor', {})).rejects.toThrow(
      BadRequestException,
    );
  });
});

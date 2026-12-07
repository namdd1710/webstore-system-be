import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { RequestContext } from '../../../common/http/request-context';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { PageResult, ThemeListQuery, ThemeRecord, ThemeWriteInput } from '../domain/theme';
import { ThemeRepository } from './theme.repository';

@Injectable()
export class ThemesService {
  constructor(
    private readonly themes: ThemeRepository,
    private readonly audit: AuditLogRepository,
  ) {}

  listPublic(query: ThemeListQuery): Promise<PageResult<ThemeRecord>> {
    this.validatePriceRange(query);
    return this.themes.listPublic(query);
  }

  async getPublic(slug: string): Promise<ThemeRecord> {
    const theme = await this.themes.findPublicBySlug(slug);
    if (!theme) throw new NotFoundException('Theme not found');
    return theme;
  }

  async related(slug: string, limit = 4): Promise<ThemeRecord[]> {
    return this.themes.listRelated(await this.getPublic(slug), limit);
  }

  listAdmin(query: ThemeListQuery): Promise<PageResult<ThemeRecord>> {
    this.validatePriceRange(query);
    return this.themes.listAdmin(query);
  }

  async getAdmin(id: string): Promise<ThemeRecord> {
    const theme = await this.themes.findById(id);
    if (!theme) throw new NotFoundException('Theme not found');
    return theme;
  }

  async create(input: ThemeWriteInput, actorId: string, context: RequestContext) {
    this.validateStatus(input);
    this.validateDemo(input);
    const theme = await this.themes.create(input, actorId);
    await this.audit.log({
      userId: actorId,
      action: 'theme.create',
      resource: 'theme',
      resourceId: theme._id,
      changes: { after: theme },
      ...context,
    });
    return theme;
  }

  async update(id: string, input: ThemeWriteInput, actorId: string, context: RequestContext) {
    this.validateStatus(input);
    const before = await this.getAdmin(id);
    this.validateDemo({ ...before, ...input });
    const theme = await this.themes.update(id, input, actorId);
    if (!theme) throw new NotFoundException('Theme not found');
    await this.audit.log({
      userId: actorId,
      action: 'theme.update',
      resource: 'theme',
      resourceId: id,
      changes: { before, after: theme },
      ...context,
    });
    return theme;
  }

  async remove(id: string, actorId: string, context: RequestContext): Promise<void> {
    const before = await this.getAdmin(id);
    const deleted = await this.themes.softDelete(id, actorId, new Date());
    if (!deleted) throw new NotFoundException('Theme not found');
    await this.audit.log({
      userId: actorId,
      action: 'theme.delete',
      resource: 'theme',
      resourceId: id,
      changes: { before, after: deleted },
      ...context,
    });
  }

  async publish(id: string, actorId: string, context: RequestContext) {
    const before = await this.getAdmin(id);
    if (before.status === 'published') return before;
    const theme = await this.themes.publish(id, actorId, new Date());
    if (!theme) throw new NotFoundException('Theme not found');
    await this.audit.log({
      userId: actorId,
      action: 'theme.publish',
      resource: 'theme',
      resourceId: id,
      changes: { before, after: theme },
      ...context,
    });
    return theme;
  }

  private validatePriceRange(query: ThemeListQuery): void {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException('minPrice must be less than or equal to maxPrice');
    }
  }

  private validateStatus(input: ThemeWriteInput): void {
    if (input.status === 'published') {
      throw new BadRequestException('Use the publish endpoint to publish a theme');
    }
  }

  private validateDemo(input: ThemeWriteInput): void {
    if (!input.demoUrl) return;
    const url = String(input.demoUrl);
    if ((input.demoType ?? 'internal') === 'internal') {
      if (!/^\/(?!\/)/.test(url) || /[\\\s]/.test(url)) {
        throw new BadRequestException('Internal demoUrl must be an absolute local path');
      }
    } else {
      try {
        if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error();
      } catch {
        throw new BadRequestException('External demoUrl must be an HTTP(S) URL');
      }
    }
  }
}

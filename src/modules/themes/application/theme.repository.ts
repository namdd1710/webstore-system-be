import type { PageResult, ThemeListQuery, ThemeRecord, ThemeWriteInput } from '../domain/theme';

export abstract class ThemeRepository {
  abstract listPublic(query: ThemeListQuery): Promise<PageResult<ThemeRecord>>;
  abstract findPublicBySlug(slug: string): Promise<ThemeRecord | null>;
  abstract listRelated(theme: ThemeRecord, limit: number): Promise<ThemeRecord[]>;
  abstract listAdmin(query: ThemeListQuery): Promise<PageResult<ThemeRecord>>;
  abstract findById(id: string): Promise<ThemeRecord | null>;
  abstract create(input: ThemeWriteInput, actorId: string): Promise<ThemeRecord>;
  abstract update(id: string, input: ThemeWriteInput, actorId: string): Promise<ThemeRecord | null>;
  abstract softDelete(id: string, actorId: string, deletedAt: Date): Promise<ThemeRecord | null>;
  abstract publish(id: string, actorId: string, publishedAt: Date): Promise<ThemeRecord | null>;
}

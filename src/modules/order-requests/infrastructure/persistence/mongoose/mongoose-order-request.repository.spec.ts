import 'reflect-metadata';
import { Mongoose } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import {
  Theme,
  ThemeSchema,
} from '../../../../themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import { MongooseOrderRequestRepository } from './mongoose-order-request.repository';

const themeId = '507f1f77bcf86cd799439012';
const themeSlug = 'minimal-store';

function setup() {
  const mongo = new Mongoose();
  const themes = mongo.model<Theme>('Theme', ThemeSchema);
  const theme = new themes({
    _id: themeId,
    name: 'Minimal Store',
    slug: themeSlug,
    status: 'published',
  });
  const query = themes.findOne();
  const exec = vi.spyOn(query, 'exec').mockResolvedValue(theme);
  vi.spyOn(themes, 'findOne').mockImplementation((filter, projection) => {
    query.setQuery(filter!);
    query.select(projection!);
    return query;
  });
  const repository = new MongooseOrderRequestRepository({} as never, themes, {} as never);
  return { repository, query, exec };
}

describe('order request theme snapshot lookup', () => {
  it.each([
    ['ID alone', { themeId }, { _id: themeId }],
    ['slug alone', { themeSlug }, { slug: themeSlug }],
    ['ID and slug', { themeId, themeSlug }, { _id: themeId, slug: themeSlug }],
    ['slug with a null ID', { themeId: null, themeSlug }, { slug: themeSlug }],
  ])('requires a published, nondeleted theme matching %s', async (_label, reference, filter) => {
    const { repository, query } = setup();
    const snapshot = await repository.findPublishedThemeSnapshot(reference);
    expect(query.getFilter()).toEqual({ ...filter, status: 'published', deletedAt: null });
    expect(query.projection()).toEqual({ name: 1, slug: 1 });
    expect(snapshot).toEqual({ themeId, themeName: 'Minimal Store', themeSlug });
  });

  it('returns no snapshot when the reference and visibility filters match no theme', async () => {
    const { repository, exec } = setup();
    exec.mockResolvedValue(null);
    await expect(
      repository.findPublishedThemeSnapshot({ themeSlug: 'hidden' }),
    ).resolves.toBeNull();
  });
});

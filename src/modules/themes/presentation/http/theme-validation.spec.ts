import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { CreateThemeDto, ListThemesDto, UpdateThemeDto } from './dto/theme.dto';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });

describe('Theme HTTP input validation', () => {
  it('parses numeric and boolean filters without turning false into true', async () => {
    const query = await pipe.transform(
      { page: '2', minPrice: '0', isFeatured: 'false', techStack: 'React,Next.js' },
      { type: 'query', metatype: ListThemesDto },
    );
    expect(query).toMatchObject({
      page: 2,
      minPrice: 0,
      isFeatured: false,
      techStack: ['React', 'Next.js'],
    });
  });

  it('allows partial edits but rejects invalid pagination and ObjectIds', async () => {
    await expect(
      pipe.transform({ name: 'Edited' }, { type: 'body', metatype: UpdateThemeDto }),
    ).resolves.toMatchObject({ name: 'Edited' });
    for (const input of [
      { limit: '101' },
      { page: '0' },
      { categoryId: 'wrong' },
      { includeDeleted: 'perhaps' },
    ]) {
      await expect(
        pipe.transform(input, { type: 'query', metatype: ListThemesDto }),
      ).rejects.toThrow();
    }
  });

  it('requires the publish endpoint and rejects server-controlled fields on writes', async () => {
    for (const input of [
      { status: 'published' },
      { deletedAt: null },
      { stats: { views: 100 } },
      { name: null },
    ]) {
      await expect(
        pipe.transform(input, { type: 'body', metatype: UpdateThemeDto }),
      ).rejects.toThrow();
    }
    await expect(
      pipe.transform({ name: 'A', slug: 'a' }, { type: 'body', metatype: CreateThemeDto }),
    ).resolves.toMatchObject({ name: 'A', slug: 'a' });
  });

  it('accepts ObjectId strings for image writes and nullable thumbnail/OG image fields', async () => {
    const id = '507f1f77bcf86cd799439011';
    for (const metatype of [CreateThemeDto, UpdateThemeDto]) {
      const input = { name: 'A', slug: 'a', thumbnail: id, gallery: [id], seo: { ogImage: id } };
      await expect(pipe.transform(input, { type: 'body', metatype })).resolves.toMatchObject(input);
      const cleared = {
        name: 'A',
        slug: 'a',
        thumbnail: null,
        gallery: [],
        seo: { ogImage: null },
      };
      await expect(pipe.transform(cleared, { type: 'body', metatype })).resolves.toMatchObject(
        cleared,
      );
      await expect(
        pipe.transform(
          { ...input, thumbnail: { _id: id, url: '/image.jpg' } },
          { type: 'body', metatype },
        ),
      ).rejects.toThrow();
    }
  });
});

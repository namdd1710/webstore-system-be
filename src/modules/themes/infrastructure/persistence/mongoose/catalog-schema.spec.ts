import 'reflect-metadata';
import { Mongoose, Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { CategorySchema } from '../../../../categories/infrastructure/persistence/mongoose/schemas/category.schema';
import { MediaSchema } from '../../../../media/infrastructure/persistence/mongoose/schemas/media.schema';
import { TagSchema } from './schemas/tag.schema';
import { ThemeSchema } from './schemas/theme.schema';

describe('Catalog persistence contract', () => {
  const mongo = new Mongoose();
  const themes = mongo.model('Theme', ThemeSchema);
  const media = mongo.model('Media', MediaSchema);
  const id = new Types.ObjectId().toString();

  it('casts media/category/tag and actor references to BSON ObjectIds', () => {
    const theme = new themes({
      categoryIds: [id],
      tagIds: [id],
      thumbnail: id,
      gallery: [id],
      fileId: id,
      createdBy: id,
      updatedBy: id,
    });
    for (const value of [
      theme.categoryIds[0],
      theme.tagIds[0],
      theme.thumbnail,
      theme.gallery[0],
      theme.fileId,
      theme.createdBy,
      theme.updatedBy,
    ]) {
      expect(value).toBeInstanceOf(Types.ObjectId);
    }
    expect(new media({ uploadedBy: id }).uploadedBy).toBeInstanceOf(Types.ObjectId);
  });

  it('defaults to a draft with empty scale fields, zero stats and no soft-delete date', () => {
    const theme = new themes({ name: 'Draft', slug: 'draft' });
    expect(theme.status).toBe('draft');
    expect(theme.deletedAt).toBeNull();
    expect(theme.licenseTypes).toEqual([]);
    expect(theme.fileId).toBeNull();
    expect(theme.stats.toObject()).toEqual({
      views: 0,
      orderRequestCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
    });
    expect(theme.validateSync()).toBeUndefined();
  });

  it('declares brief text/category/price indexes and unique slugs', () => {
    const indexes = ThemeSchema.indexes();
    expect(indexes).toContainEqual([{ slug: 1 }, expect.objectContaining({ unique: true })]);
    expect(indexes).toContainEqual([{ categoryIds: 1, status: 1 }, expect.any(Object)]);
    expect(indexes).toContainEqual([
      { name: 'text', shortDescription: 'text', 'seo.title': 'text' },
      expect.any(Object),
    ]);
    expect(indexes).toContainEqual([
      { status: 1, isFeatured: 1, createdAt: -1 },
      expect.any(Object),
    ]);
    expect(indexes).toContainEqual([{ price: 1 }, expect.any(Object)]);
    for (const schema of [CategorySchema, TagSchema]) {
      expect(schema.indexes()).toContainEqual([
        { slug: 1 },
        expect.objectContaining({ unique: true }),
      ]);
    }
    expect(CategorySchema.indexes()).toContainEqual([
      { parentId: 1, order: 1 },
      expect.any(Object),
    ]);
  });
});

import 'reflect-metadata';
import { Mongoose, Model, Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { MongooseThemeRepository } from './mongoose-theme.repository';
import { Theme, ThemeSchema } from './schemas/theme.schema';
import type { ThemeRecord } from '../../../domain/theme';

function setup() {
  const mongo = new Mongoose();
  const model = mongo.model<Theme>('Theme', ThemeSchema);
  const find = model.find.bind(model);
  const findOne = model.findOne.bind(model);
  const update = model.findOneAndUpdate.bind(model);
  const records = [new model({ name: 'Catalog', slug: 'catalog', status: 'published' })];
  const queries: ReturnType<typeof model.find>[] = [];
  const singles: ReturnType<typeof model.findOne>[] = [];
  const updates: ReturnType<typeof model.findOneAndUpdate>[] = [];
  vi.spyOn(model, 'find').mockImplementation((filter) => {
    const query = find(filter);
    vi.spyOn(query, 'exec').mockResolvedValue(records);
    queries.push(query);
    return query;
  });
  vi.spyOn(model, 'findOne').mockImplementation((filter) => {
    const query = findOne(filter);
    vi.spyOn(query, 'exec').mockResolvedValue(null);
    singles.push(query);
    return query;
  });
  vi.spyOn(model, 'findOneAndUpdate').mockImplementation((filter, change, options) => {
    const query = update(filter, change, options);
    vi.spyOn(query, 'exec').mockResolvedValue(records[0]);
    updates.push(query);
    return query;
  });
  vi.spyOn(model, 'countDocuments').mockReturnValue({ exec: async () => 23 } as never);
  return {
    model,
    repository: new MongooseThemeRepository(model, {} as never, {} as never, {} as never),
    queries,
    singles,
    updates,
  };
}

describe('Theme MongoDB queries', () => {
  it('combines text/category/tag/price/featured/tech filters with public visibility and pagination', async () => {
    const { model, repository, queries } = setup();
    const categoryId = new Types.ObjectId().toString();
    const tagId = new Types.ObjectId().toString();
    const result = await repository.listPublic({
      search: 'fashion',
      categoryId,
      tagId,
      minPrice: 10,
      maxPrice: 200,
      isFeatured: false,
      techStack: ['Next.js'],
      sort: 'price_asc',
      page: 2,
      limit: 5,
      includeDeleted: true,
      status: 'draft',
    });
    expect(queries[0].getFilter()).toEqual({
      status: 'published',
      deletedAt: null,
      categoryIds: categoryId,
      tagIds: tagId,
      price: { $gte: 10, $lte: 200 },
      isFeatured: false,
      techStack: { $in: ['Next.js'] },
      $text: { $search: 'fashion' },
    });
    expect(model.countDocuments).toHaveBeenCalledWith(queries[0].getFilter());
    expect(queries[0].getOptions()).toMatchObject({
      sort: { price: 1, createdAt: -1 },
      skip: 5,
      limit: 5,
    });
    expect(queries[0].cast(model).categoryIds).toBeInstanceOf(Types.ObjectId);
    expect(result.pagination).toEqual({ page: 2, limit: 5, total: 23, totalPages: 5 });
    expect(typeof result.items[0]._id).toBe('string');
  });

  it('excludes deleted themes in public detail and related queries, and excludes the source theme', async () => {
    const { repository, singles, queries } = setup();
    await repository.findPublicBySlug('hidden');
    expect(singles[0].getFilter()).toEqual({
      slug: 'hidden',
      status: 'published',
      deletedAt: null,
    });
    const theme = {
      _id: new Types.ObjectId().toString(),
      categoryIds: [new Types.ObjectId().toString()],
    } as ThemeRecord;
    await repository.listRelated(theme, 4);
    expect(queries[0].getFilter()).toEqual({
      _id: { $ne: theme._id },
      categoryIds: { $in: theme.categoryIds },
      status: 'published',
      deletedAt: null,
    });
    expect(queries[0].getOptions().limit).toBe(4);
  });

  it('includes deleted themes only in an explicit admin list and filters admin status', async () => {
    const { repository, queries } = setup();
    await repository.listAdmin({ status: 'draft' });
    await repository.listAdmin({ includeDeleted: true });
    expect(queries[0].getFilter()).toEqual({ status: 'draft', deletedAt: null });
    expect(queries[1].getFilter()).toEqual({});
  });

  it('soft-deletes and publishes with atomic predicates that cannot match deleted themes', async () => {
    const { repository, updates } = setup();
    const id = new Types.ObjectId().toString();
    const actor = new Types.ObjectId().toString();
    const date = new Date();
    await repository.softDelete(id, actor, date);
    expect(updates[0].getFilter()).toEqual({ _id: id, deletedAt: null });
    expect(updates[0].getUpdate()).toMatchObject({ $set: { deletedAt: date, updatedBy: actor } });
    await repository.publish(id, actor, date);
    expect(updates[1].getFilter()).toEqual({ _id: id, deletedAt: null });
    expect(updates[1].getUpdate()).toMatchObject({
      $set: { status: 'published', publishedAt: date, updatedBy: actor },
    });
  });
});

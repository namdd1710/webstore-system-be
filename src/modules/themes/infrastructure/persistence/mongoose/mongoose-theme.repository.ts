import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Category } from '../../../../categories/infrastructure/persistence/mongoose/schemas/category.schema';
import type { MediaRecord } from '../../../../media/domain/media';
import { Media } from '../../../../media/infrastructure/persistence/mongoose/schemas/media.schema';
import { ThemeRepository } from '../../../application/theme.repository';
import type {
  PageResult,
  ThemeListQuery,
  ThemeRecord,
  ThemeWriteInput,
} from '../../../domain/theme';
import { Theme, ThemeDocument } from './schemas/theme.schema';
import { Tag } from './schemas/tag.schema';

@Injectable()
export class MongooseThemeRepository extends ThemeRepository {
  constructor(
    @InjectModel(Theme.name) private readonly themes: Model<Theme>,
    @InjectModel(Category.name) private readonly categories: Model<Category>,
    @InjectModel(Tag.name) private readonly tags: Model<Tag>,
    @InjectModel(Media.name) private readonly media: Model<Media>,
  ) {
    super();
  }

  listPublic(query: ThemeListQuery): Promise<PageResult<ThemeRecord>> {
    const filter = this.makeFilter(query, true);
    return this.paginate(filter, query);
  }

  async findPublicBySlug(slug: string): Promise<ThemeRecord | null> {
    const theme = await this.themes.findOne({ slug, status: 'published', deletedAt: null }).exec();
    return theme ? this.toRecord(theme) : null;
  }

  async listRelated(theme: ThemeRecord, limit: number): Promise<ThemeRecord[]> {
    const categoryIds = (theme.categoryIds as unknown[] | undefined) ?? [];
    if (!categoryIds.length) return [];
    const related = await this.themes
      .find({
        _id: { $ne: theme._id },
        categoryIds: { $in: categoryIds },
        status: 'published',
        deletedAt: null,
      })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(limit)
      .exec();
    return this.toRecords(related);
  }

  listAdmin(query: ThemeListQuery): Promise<PageResult<ThemeRecord>> {
    return this.paginate(this.makeFilter(query, false), query);
  }

  async findById(id: string): Promise<ThemeRecord | null> {
    const theme = await this.themes.findOne({ _id: id, deletedAt: null }).exec();
    return theme ? this.toRecord(theme) : null;
  }

  async create(input: ThemeWriteInput, actorId: string): Promise<ThemeRecord> {
    await this.validateReferences(input);
    try {
      const theme = await this.themes.create({ ...input, createdBy: actorId, updatedBy: actorId });
      await this.refreshCounts(theme);
      return this.toRecord(theme);
    } catch (error) {
      this.rethrowDuplicate(error);
    }
  }

  async update(id: string, input: ThemeWriteInput, actorId: string): Promise<ThemeRecord | null> {
    await this.validateReferences(input);
    const before =
      input.categoryIds !== undefined || input.tagIds !== undefined
        ? await this.findById(id)
        : null;
    try {
      const theme = await this.themes
        .findOneAndUpdate(
          { _id: id, deletedAt: null },
          { $set: { ...input, updatedBy: actorId } },
          { new: true, runValidators: true },
        )
        .exec();
      if (theme && (before || input.status !== undefined)) await this.refreshCounts(theme, before);
      return theme ? this.toRecord(theme) : null;
    } catch (error) {
      this.rethrowDuplicate(error);
    }
  }

  async softDelete(id: string, actorId: string, deletedAt: Date): Promise<ThemeRecord | null> {
    const theme = await this.themes
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { $set: { deletedAt, updatedBy: actorId } },
        { new: true },
      )
      .exec();
    if (theme) await this.refreshCounts(theme);
    return theme ? this.toRecord(theme) : null;
  }

  async publish(id: string, actorId: string, publishedAt: Date): Promise<ThemeRecord | null> {
    const theme = await this.themes
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { $set: { status: 'published', publishedAt, updatedBy: actorId } },
        { new: true, runValidators: true },
      )
      .exec();
    if (theme) await this.refreshCounts(theme);
    return theme ? this.toRecord(theme) : null;
  }

  private async validateReferences(input: ThemeWriteInput): Promise<void> {
    for (const [field, model] of [
      ['categoryIds', this.categories],
      ['tagIds', this.tags],
    ] as const) {
      const ids = input[field] as string[] | undefined;
      if (
        ids &&
        (await (model as Model<Category | Tag>).countDocuments({ _id: { $in: ids } }).exec()) !==
          new Set(ids).size
      ) {
        throw new BadRequestException(`One or more ${field} do not exist`);
      }
    }
    const seo = input.seo as { ogImage?: string | null } | undefined;
    const imageIds = [
      ...((input.gallery as string[] | undefined) ?? []),
      input.thumbnail,
      seo?.ogImage,
    ].filter(Boolean) as string[];
    if (
      imageIds.length &&
      (await this.media.countDocuments({ _id: { $in: imageIds }, type: 'image' }).exec()) !==
        new Set(imageIds).size
    ) {
      throw new BadRequestException(
        'thumbnail, gallery and seo.ogImage must reference existing image media',
      );
    }
    if (input.fileId && !(await this.media.exists({ _id: input.fileId, type: 'file' }))) {
      throw new BadRequestException('fileId must reference existing file media');
    }
  }

  private async refreshCounts(theme: ThemeDocument, before?: ThemeRecord | null): Promise<void> {
    const categoryIds = new Set([
      ...theme.categoryIds.map(String),
      ...((before?.categoryIds as string[] | undefined) ?? []),
    ]);
    const tagIds = new Set([
      ...theme.tagIds.map(String),
      ...((before?.tagIds as string[] | undefined) ?? []),
    ]);
    await Promise.all([
      ...[...categoryIds].map(async (id) => {
        const themeCount = await this.themes
          .countDocuments({ categoryIds: id, status: 'published', deletedAt: null })
          .exec();
        await this.categories.updateOne({ _id: id }, { $set: { themeCount } }).exec();
      }),
      ...[...tagIds].map(async (id) => {
        const themeCount = await this.themes
          .countDocuments({ tagIds: id, status: 'published', deletedAt: null })
          .exec();
        await this.tags.updateOne({ _id: id }, { $set: { themeCount } }).exec();
      }),
    ]);
  }

  private makeFilter(query: ThemeListQuery, publicOnly: boolean): FilterQuery<Theme> {
    const filter: FilterQuery<Theme> = publicOnly
      ? { status: 'published', deletedAt: null }
      : query.includeDeleted
        ? {}
        : { deletedAt: null };
    if (!publicOnly && query.status) filter.status = query.status;
    if (query.categoryId) filter.categoryIds = query.categoryId;
    if (query.tagId) filter.tagIds = query.tagId;
    if (query.isFeatured !== undefined) filter.isFeatured = query.isFeatured;
    if (query.techStack?.length) filter.techStack = { $in: query.techStack };
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      const price: { $gte?: number; $lte?: number } = {};
      if (query.minPrice !== undefined) price.$gte = query.minPrice;
      if (query.maxPrice !== undefined) price.$lte = query.maxPrice;
      filter.price = price;
    }
    if (query.search) filter.$text = { $search: query.search };
    return filter;
  }

  private async paginate(
    filter: FilterQuery<Theme>,
    query: ThemeListQuery,
  ): Promise<PageResult<ThemeRecord>> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 12));
    const [items, total] = await Promise.all([
      this.themes
        .find(filter)
        .sort(this.sortFor(query.sort))
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.themes.countDocuments(filter).exec(),
    ]);
    return {
      items: await this.toRecords(items),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  private sortFor(sort?: string): Record<string, 1 | -1> {
    switch (sort) {
      case 'oldest':
        return { createdAt: 1 };
      case 'price_asc':
        return { price: 1, createdAt: -1 };
      case 'price_desc':
        return { price: -1, createdAt: -1 };
      case 'popular':
        return { 'stats.views': -1, createdAt: -1 };
      case 'featured':
        return { isFeatured: -1, createdAt: -1 };
      case 'newest':
      default:
        return { createdAt: -1 };
    }
  }

  private async toRecord(theme: ThemeDocument): Promise<ThemeRecord> {
    const [record] = await this.toRecords([theme]);
    return record;
  }

  private async toRecords(themes: ThemeDocument[]): Promise<ThemeRecord[]> {
    const imageIds = [
      ...new Set(
        themes
          .flatMap((theme) => [theme.thumbnail, ...(theme.gallery ?? []), theme.seo?.ogImage])
          .filter((id) => id != null)
          .map(String),
      ),
    ];
    const images = imageIds.length ? await this.media.find({ _id: { $in: imageIds } }).exec() : [];
    const mediaById = new Map(
      images.map((image) => {
        const result = image.toObject({ flattenObjectIds: true }) as unknown as MediaRecord;
        const id = image._id.toString();
        return [id, { ...result, _id: id }];
      }),
    );
    const resolve = (id: Types.ObjectId | null | undefined): MediaRecord | null =>
      id ? (mediaById.get(id.toString()) ?? null) : null;

    return themes.map((theme) => {
      const result = theme.toObject({ flattenObjectIds: true }) as unknown as ThemeRecord;
      return {
        ...result,
        _id: theme._id.toString(),
        thumbnail: resolve(theme.thumbnail),
        gallery: (theme.gallery ?? []).flatMap((id) => {
          const image = resolve(id);
          return image ? [image] : [];
        }),
        ...(theme.seo
          ? {
              seo: {
                ...(result.seo as Record<string, unknown>),
                ogImage: resolve(theme.seo.ogImage),
              },
            }
          : {}),
      };
    });
  }

  private rethrowDuplicate(error: unknown): never {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      throw new ConflictException('A theme with this slug already exists');
    }
    throw error;
  }
}

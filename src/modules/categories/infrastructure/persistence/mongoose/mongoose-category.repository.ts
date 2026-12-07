import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Theme } from '../../../../themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import { Media } from '../../../../media/infrastructure/persistence/mongoose/schemas/media.schema';
import { CategoryRepository } from '../../../application/category.repository';
import type { CategoryInput, CategoryRecord } from '../../../domain/category';
import { Category, CategoryDocument } from './schemas/category.schema';

@Injectable()
export class MongooseCategoryRepository extends CategoryRepository {
  constructor(
    @InjectModel(Category.name) private readonly categories: Model<Category>,
    @InjectModel(Theme.name) private readonly themes: Model<Theme>,
    @InjectModel(Media.name) private readonly media: Model<Media>,
  ) {
    super();
  }

  async listPublic(): Promise<CategoryRecord[]> {
    return (
      await this.categories.find({ status: 'active' }).sort({ order: 1, name: 1 }).exec()
    ).map((category) => this.toRecord(category));
  }

  async listAdmin(): Promise<CategoryRecord[]> {
    return (await this.categories.find().sort({ order: 1, name: 1 }).exec()).map((category) =>
      this.toRecord(category),
    );
  }

  async findById(id: string): Promise<CategoryRecord | null> {
    const category = await this.categories.findById(id).exec();
    return category ? this.toRecord(category) : null;
  }

  async create(input: CategoryInput): Promise<CategoryRecord> {
    await this.validateReferences(input);
    try {
      return this.toRecord(await this.categories.create(input));
    } catch (error) {
      this.rethrowDuplicate(error);
    }
  }

  async update(id: string, input: CategoryInput): Promise<CategoryRecord | null> {
    await this.validateReferences(input, id);
    try {
      const category = await this.categories
        .findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true })
        .exec();
      return category ? this.toRecord(category) : null;
    } catch (error) {
      this.rethrowDuplicate(error);
    }
  }

  async delete(id: string): Promise<boolean> {
    if (await this.categories.exists({ parentId: id })) {
      throw new ConflictException('Move or delete child categories before deleting this category');
    }
    if (await this.themes.exists({ categoryIds: id, deletedAt: null })) {
      throw new ConflictException('Remove this category from themes before deleting it');
    }
    return (await this.categories.deleteOne({ _id: id }).exec()).deletedCount === 1;
  }

  private async validateReferences(input: CategoryInput, id?: string): Promise<void> {
    let parentId = input.parentId as string | null | undefined;
    const visited = new Set(id ? [id] : []);
    while (parentId) {
      if (visited.has(parentId))
        throw new BadRequestException('Category hierarchy cannot contain a cycle');
      visited.add(parentId);
      const parent = await this.categories.findById(parentId).exec();
      if (!parent) throw new BadRequestException('parentId must reference an existing category');
      parentId = parent.parentId?.toString();
    }
    if (input.thumbnail && !(await this.media.exists({ _id: input.thumbnail, type: 'image' }))) {
      throw new BadRequestException('thumbnail must reference existing image media');
    }
  }

  private toRecord(category: CategoryDocument): CategoryRecord {
    const result = category.toObject({ flattenObjectIds: true }) as unknown as CategoryRecord;
    return { ...result, _id: category._id.toString() };
  }

  private rethrowDuplicate(error: unknown): never {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      throw new ConflictException('A category with this slug already exists');
    }
    throw error;
  }
}

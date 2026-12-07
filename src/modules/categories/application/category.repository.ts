import type { CategoryInput, CategoryRecord } from '../domain/category';

export abstract class CategoryRepository {
  abstract listPublic(): Promise<CategoryRecord[]>;
  abstract listAdmin(): Promise<CategoryRecord[]>;
  abstract findById(id: string): Promise<CategoryRecord | null>;
  abstract create(input: CategoryInput): Promise<CategoryRecord>;
  abstract update(id: string, input: CategoryInput): Promise<CategoryRecord | null>;
  abstract delete(id: string): Promise<boolean>;
}

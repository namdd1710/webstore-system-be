export type ThemeStatus = 'draft' | 'published' | 'archived';

export interface ThemeRecord extends Record<string, unknown> {
  _id: string;
  name: string;
  slug: string;
  status: ThemeStatus;
  deletedAt: Date | null;
}

export interface ThemeListQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  tagId?: string;
  minPrice?: number;
  maxPrice?: number;
  isFeatured?: boolean;
  techStack?: string[];
  sort?: string;
  status?: ThemeStatus;
  includeDeleted?: boolean;
}

export type ThemeWriteInput = Record<string, unknown>;

export interface PageResult<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

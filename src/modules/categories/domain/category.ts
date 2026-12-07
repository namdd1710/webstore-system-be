export interface CategoryRecord extends Record<string, unknown> {
  _id: string;
  name: string;
  slug: string;
  status: 'active' | 'inactive';
}

export interface CategoryInput extends Record<string, unknown> {}

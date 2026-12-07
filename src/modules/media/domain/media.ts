export interface MediaInput extends Record<string, unknown> {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  key?: string;
  provider?: 'r2' | 's3';
  type: 'image' | 'file';
}

export interface MediaRecord extends Record<string, unknown> {
  _id: string;
  filename: string;
  url: string;
}

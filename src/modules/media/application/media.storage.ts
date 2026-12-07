import type { MediaInput } from '../domain/media';

export interface MediaFile {
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

export type StoredMedia = Pick<MediaInput, 'filename' | 'key' | 'url' | 'provider'>;

export abstract class MediaStorage {
  abstract readonly enabled: boolean;
  abstract upload(file: MediaFile): Promise<StoredMedia>;
}

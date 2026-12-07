import type { MediaInput, MediaRecord } from '../domain/media';

export abstract class MediaRepository {
  abstract create(input: MediaInput, actorId: string): Promise<MediaRecord>;
}

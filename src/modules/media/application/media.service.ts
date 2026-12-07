import { BadRequestException, Injectable } from '@nestjs/common';
import type { RequestContext } from '../../../common/http/request-context';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { MediaInput } from '../domain/media';
import { MediaRepository } from './media.repository';
import { MediaFile, MediaStorage } from './media.storage';

@Injectable()
export class MediaService {
  constructor(
    private readonly media: MediaRepository,
    private readonly audit: AuditLogRepository,
    private readonly storage: MediaStorage,
  ) {}

  get fileUploadsEnabled() {
    return this.storage.enabled;
  }

  async uploadFile(
    file: MediaFile,
    type: MediaInput['type'] | undefined,
    actorId: string,
    context: RequestContext,
  ) {
    if (!this.storage.enabled) {
      throw new BadRequestException('File uploads require R2 configuration; send JSON metadata');
    }
    const metadata = {
      originalName: file.originalName.trim(),
      mimeType: file.mimeType,
      size: file.buffer.length,
      type: type ?? (file.mimeType.startsWith('image/') ? 'image' : 'file'),
    };
    if (
      !metadata.originalName ||
      metadata.originalName.length > 255 ||
      !metadata.mimeType ||
      metadata.mimeType.length > 120
    ) {
      throw new BadRequestException('Invalid file name or MIME type');
    }
    this.validateFile(metadata);
    const stored = await this.storage.upload(file);
    return this.upload({ ...metadata, ...stored }, actorId, context);
  }

  async upload(input: MediaInput, actorId: string, context: RequestContext) {
    this.validateFile(input);
    if (!/^\/(?!\/)/.test(input.url) || /[\\\s]/.test(input.url)) {
      try {
        if (!['http:', 'https:'].includes(new URL(input.url).protocol)) throw new Error();
      } catch {
        throw new BadRequestException('url must be an HTTP(S) URL or an absolute local path');
      }
    }
    const media = await this.media.create(input, actorId);
    await this.audit.log({
      userId: actorId,
      action: 'media.upload',
      resource: 'media',
      resourceId: media._id,
      changes: { after: media },
      ...context,
    });
    return media;
  }

  private validateFile(input: Pick<MediaInput, 'type' | 'mimeType' | 'size'>) {
    if (!Number.isInteger(input.size) || input.size < 0 || input.size > 100 * 1024 * 1024) {
      throw new BadRequestException('Media must be at most 100 MB');
    }
    if (
      input.type === 'image' &&
      (!/^image\/(jpeg|png|gif|webp|avif)$/.test(input.mimeType) || input.size > 10 * 1024 * 1024)
    ) {
      throw new BadRequestException(
        'Image metadata must use JPEG, PNG, GIF, WebP or AVIF and be at most 10 MB',
      );
    }
    if (input.type === 'file' && input.mimeType.startsWith('image/')) {
      throw new BadRequestException('Image media must use type=image');
    }
  }
}

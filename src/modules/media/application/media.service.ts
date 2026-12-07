import { BadRequestException, Injectable } from '@nestjs/common';
import type { RequestContext } from '../../../common/http/request-context';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { MediaInput } from '../domain/media';
import { MediaRepository } from './media.repository';

@Injectable()
export class MediaService {
  constructor(
    private readonly media: MediaRepository,
    private readonly audit: AuditLogRepository,
  ) {}

  async upload(input: MediaInput, actorId: string, context: RequestContext) {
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
}

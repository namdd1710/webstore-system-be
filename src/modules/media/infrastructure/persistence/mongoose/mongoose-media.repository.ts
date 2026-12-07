import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MediaRepository } from '../../../application/media.repository';
import type { MediaInput, MediaRecord } from '../../../domain/media';
import { Media, MediaDocument } from './schemas/media.schema';

@Injectable()
export class MongooseMediaRepository extends MediaRepository {
  constructor(@InjectModel(Media.name) private readonly media: Model<Media>) {
    super();
  }

  async create(input: MediaInput, actorId: string): Promise<MediaRecord> {
    const document = await this.media.create({ ...input, uploadedBy: actorId });
    return this.toRecord(document);
  }

  private toRecord(document: MediaDocument): MediaRecord {
    const result = document.toObject({ flattenObjectIds: true }) as unknown as MediaRecord;
    return { ...result, _id: document._id.toString() };
  }
}

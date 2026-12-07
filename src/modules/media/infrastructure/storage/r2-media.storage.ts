import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { MediaFile, MediaStorage, StoredMedia } from '../../application/media.storage';

function r2Config(config: ConfigService) {
  const accountId = config.get<string>('R2_ACCOUNT_ID')?.trim();
  const accessKeyId = config.get<string>('R2_ACCESS_KEY_ID')?.trim();
  const secretAccessKey = config.get<string>('R2_SECRET_ACCESS_KEY')?.trim();
  const bucket = config.get<string>('R2_BUCKET')?.trim();
  const publicBaseUrl = config.get<string>('R2_PUBLIC_BASE_URL')?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicBaseUrl) return;
  return { accountId, accessKeyId, secretAccessKey, bucket, publicBaseUrl };
}

@Injectable()
export class R2MediaStorage extends MediaStorage {
  private readonly config: ReturnType<typeof r2Config>;
  private client?: S3Client;
  readonly enabled: boolean;

  constructor(config: ConfigService) {
    super();
    this.config = r2Config(config);
    this.enabled = this.config !== undefined;
  }

  async upload(file: MediaFile): Promise<StoredMedia> {
    if (!this.config) throw new ServiceUnavailableException('R2 upload is not configured');

    const { accountId, accessKeyId, secretAccessKey, bucket, publicBaseUrl } = this.config;
    const extension = extname(file.originalName)
      .replace(/[^a-zA-Z0-9.]/g, '')
      .slice(0, 16);
    const filename = `${randomUUID()}${extension}`;
    const key = `media/${filename}`;
    const url = `${publicBaseUrl.replace(/\/+$/, '')}/${key}`;

    this.client ??= new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: 'WHEN_REQUIRED',
    });
    await this.client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimeType,
        ContentLength: file.buffer.length,
      }),
    );

    return { filename, key, url, provider: 'r2' };
  }
}

import 'reflect-metadata';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedAdmin } from '../../../../common/decorators/current-user.decorator';
import type { AuditLogRepository } from '../../../audit/application/audit-log.repository';
import type { MediaRepository } from '../../application/media.repository';
import { MediaService } from '../../application/media.service';
import type { MediaInput } from '../../domain/media';
import { R2MediaStorage } from '../../infrastructure/storage/r2-media.storage';
import { MediaController } from './media.controller';

const sdk = vi.hoisted(() => {
  const send = vi.fn();
  return {
    send,
    client: vi.fn(function () {
      return { send };
    }),
  };
});

vi.mock('@aws-sdk/client-s3', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@aws-sdk/client-s3')>()),
  S3Client: sdk.client,
}));

const r2 = {
  R2_ACCOUNT_ID: 'test-account',
  R2_ACCESS_KEY_ID: 'test-access',
  R2_SECRET_ACCESS_KEY: 'test-secret',
  R2_BUCKET: 'test-bucket',
  R2_PUBLIC_BASE_URL: 'https://cdn.example.com/assets///',
};
const metadata: MediaInput = {
  filename: 'theme.webp',
  originalName: 'Theme.webp',
  mimeType: 'image/webp',
  size: 123,
  url: '/uploads/theme.webp',
  key: 'themes/theme.webp',
  provider: 'r2',
  type: 'image',
};
const user: AuthenticatedAdmin = {
  id: 'actor',
  email: 'admin@example.com',
  roles: ['admin'],
  permissions: ['media:manage'],
};
const request = {
  ip: '127.0.0.1',
  get: () => 'media-test',
} as unknown as Request;

function setup(settings: Record<string, string> = {}) {
  const config = { get: (name: string) => settings[name] } as ConfigService;
  const storage = new R2MediaStorage(config);
  const media = { create: vi.fn(async (input) => ({ _id: 'media-id', ...input })) };
  const audit = { log: vi.fn(async () => undefined) };
  const service = new MediaService(
    media as MediaRepository,
    audit as unknown as AuditLogRepository,
    storage,
  );
  return { controller: new MediaController(service), service, media, audit };
}

function file(mimeType = 'image/webp', originalName = 'Theme.webp'): Express.Multer.File {
  return {
    originalname: originalName,
    mimetype: mimeType,
    buffer: Buffer.from('test-file-bytes'),
    size: 999,
  } as Express.Multer.File;
}

beforeEach(() => {
  vi.clearAllMocks();
  sdk.send.mockReset().mockResolvedValue({});
});

describe('media upload without complete R2 configuration', () => {
  it.each([
    ['all settings', {}],
    ...Object.keys(r2).map((key) => [key, { ...r2, [key]: '' }]),
    ['whitespace-only account ID', { ...r2, R2_ACCOUNT_ID: '  ' }],
  ] as [string, Record<string, string>][])(
    'keeps the JSON metadata stub when missing %s and makes no S3 requests',
    async (_missing, settings) => {
      const { controller, service, media, audit } = setup(settings);
      expect(service.fileUploadsEnabled).toBe(false);

      const result = await controller.upload(metadata, user, request);

      expect(result).toEqual({ _id: 'media-id', ...metadata });
      expect(media.create).toHaveBeenCalledWith(metadata, user.id);
      expect(audit.log).toHaveBeenCalledWith({
        userId: user.id,
        action: 'media.upload',
        resource: 'media',
        resourceId: result._id,
        changes: { after: result },
        ipAddress: '127.0.0.1',
        userAgent: 'media-test',
      });
      expect(sdk.client).not.toHaveBeenCalled();
      expect(sdk.send).not.toHaveBeenCalled();
    },
  );

  it('keeps JSON validation and image limits on the stub path', async () => {
    const { controller, media } = setup();
    for (const input of [
      { ...metadata, filename: '' },
      { ...metadata, extra: 'unrecognized' },
      { ...metadata, url: 'javascript:alert(1)' },
      { ...metadata, mimeType: 'image/svg+xml' },
      { ...metadata, size: 10 * 1024 * 1024 + 1 },
    ]) {
      await expect(controller.upload(input, user, request)).rejects.toThrow();
    }
    expect(media.create).not.toHaveBeenCalled();
    expect(sdk.send).not.toHaveBeenCalled();
  });

  it('rejects file bytes without R2 configuration and makes no S3 requests', async () => {
    const { controller, media } = setup();
    await expect(controller.upload({}, user, request, file())).rejects.toThrow(
      'send JSON metadata',
    );
    expect(media.create).not.toHaveBeenCalled();
    expect(sdk.client).not.toHaveBeenCalled();
    expect(sdk.send).not.toHaveBeenCalled();
  });
});

describe('media upload with complete R2 configuration', () => {
  it('sends file bytes to R2 and stores the generated public URL and file metadata', async () => {
    const { controller, media, audit } = setup(r2);
    const uploaded = file();
    const result = await controller.upload({}, user, request, uploaded);
    const input = media.create.mock.calls[0][0];

    expect(sdk.client).toHaveBeenCalledWith(
      expect.objectContaining({
        region: 'auto',
        endpoint: 'https://test-account.r2.cloudflarestorage.com',
        credentials: { accessKeyId: 'test-access', secretAccessKey: 'test-secret' },
      }),
    );
    expect(sdk.send).toHaveBeenCalledTimes(1);
    const command = sdk.send.mock.calls[0][0];
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toEqual({
      Bucket: 'test-bucket',
      Key: input.key,
      Body: uploaded.buffer,
      ContentType: 'image/webp',
      ContentLength: uploaded.buffer.length,
    });
    expect(input).toMatchObject({
      originalName: 'Theme.webp',
      mimeType: 'image/webp',
      size: uploaded.buffer.length,
      type: 'image',
      provider: 'r2',
      key: `media/${input.filename}`,
      url: `https://cdn.example.com/assets/media/${input.filename}`,
    });
    expect(input.filename).toMatch(/^[0-9a-f-]{36}\.webp$/);
    expect(result.url).toBe(input.url);
    expect(audit.log).toHaveBeenCalledTimes(1);
  });

  it('accepts a file upload with an explicit file type', async () => {
    const { controller, media } = setup(r2);
    await controller.upload({ type: 'file' }, user, request, file('application/zip', 'theme.zip'));
    expect(media.create.mock.calls[0][0]).toMatchObject({
      type: 'file',
      mimeType: 'application/zip',
    });
  });

  it('rejects missing files, invalid fields and unsupported images before storage', async () => {
    const { controller, media } = setup(r2);
    await expect(controller.upload(metadata, user, request)).rejects.toThrow('multipart file');
    await expect(controller.upload({ type: 'wrong' }, user, request, file())).rejects.toThrow();
    await expect(controller.upload({ url: metadata.url }, user, request, file())).rejects.toThrow();
    await expect(controller.upload({}, user, request, file('image/svg+xml'))).rejects.toThrow();
    expect(sdk.send).not.toHaveBeenCalled();
    expect(media.create).not.toHaveBeenCalled();
  });

  it('does not persist metadata or an audit entry after an R2 failure', async () => {
    const { controller, media, audit } = setup(r2);
    sdk.send.mockRejectedValueOnce(new Error('R2 unavailable'));
    await expect(controller.upload({}, user, request, file())).rejects.toThrow('R2 unavailable');
    expect(media.create).not.toHaveBeenCalled();
    expect(audit.log).not.toHaveBeenCalled();
  });
});

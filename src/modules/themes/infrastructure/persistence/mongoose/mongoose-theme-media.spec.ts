import 'reflect-metadata';
import { Mongoose, Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import type { AuditLogRepository } from '../../../../audit/application/audit-log.repository';
import {
  Media,
  MediaSchema,
} from '../../../../media/infrastructure/persistence/mongoose/schemas/media.schema';
import { ThemesService } from '../../../application/themes.service';
import {
  AdminThemesController,
  ThemesController,
} from '../../../presentation/http/themes.controller';
import { DEMO_THEMES } from '../../seed/catalog-seed.service';
import { MongooseThemeRepository } from './mongoose-theme.repository';
import { Theme, ThemeSchema } from './schemas/theme.schema';

function setup() {
  const mongo = new Mongoose();
  const themes = mongo.model<Theme>(Theme.name, ThemeSchema);
  const media = mongo.model<Media>(Media.name, MediaSchema);
  const actorId = new Types.ObjectId().toString();
  const images = [
    new media({
      filename: 'minimal-store.jpg',
      originalName: 'minimal-store.jpg',
      mimeType: 'image/jpeg',
      size: 0,
      type: 'image',
      provider: 'r2',
      key: 'demo/minimal-store.jpg',
      url: 'https://placehold.co/1200x800/jpeg?text=Minimal%20Store',
      uploadedBy: actorId,
    }),
    new media({
      filename: 'detail.webp',
      originalName: 'Detail.webp',
      mimeType: 'image/webp',
      size: 1024,
      type: 'image',
      url: '/uploads/detail.webp',
    }),
  ];
  const theme = new themes({
    ...DEMO_THEMES[0],
    status: 'published',
    thumbnail: images[0]._id,
    gallery: [images[1]._id, images[0]._id],
    seo: { title: 'Minimal Store', keywords: ['responsive'], ogImage: images[1]._id },
    categoryIds: [],
    tagIds: [new Types.ObjectId()],
    fileId: new Types.ObjectId(),
    createdBy: actorId,
    updatedBy: actorId,
  });
  const records = [theme];
  const find = themes.find.bind(themes);
  const findOne = themes.findOne.bind(themes);
  const update = themes.findOneAndUpdate.bind(themes);
  const findMedia = media.find.bind(media);
  const mediaQueries: ReturnType<typeof media.find>[] = [];
  const updates: ReturnType<typeof themes.findOneAndUpdate>[] = [];
  vi.spyOn(themes, 'find').mockImplementation((filter) => {
    const query = find(filter);
    vi.spyOn(query, 'exec').mockResolvedValue(records);
    return query;
  });
  vi.spyOn(themes, 'findOne').mockImplementation((filter) => {
    const query = findOne(filter);
    vi.spyOn(query, 'exec').mockResolvedValue(theme);
    return query;
  });
  vi.spyOn(themes, 'countDocuments').mockReturnValue({ exec: async () => records.length } as never);
  vi.spyOn(themes, 'create').mockResolvedValue(theme as never);
  vi.spyOn(themes, 'findOneAndUpdate').mockImplementation((filter, change, options) => {
    const query = update(filter, change, options);
    vi.spyOn(query, 'exec').mockImplementation(async () => {
      if (change && !Array.isArray(change)) theme.set(change.$set ?? {});
      return theme;
    });
    updates.push(query);
    return query;
  });
  vi.spyOn(media, 'find').mockImplementation((filter) => {
    const query = findMedia(filter);
    vi.spyOn(query, 'exec').mockResolvedValue(images);
    mediaQueries.push(query);
    return query;
  });
  vi.spyOn(media, 'countDocuments').mockReturnValue({ exec: async () => images.length } as never);
  const taxonomy = { updateOne: vi.fn(() => ({ exec: async () => undefined })) };
  const repository = new MongooseThemeRepository(
    themes,
    taxonomy as never,
    taxonomy as never,
    media,
  );
  const audit = { log: vi.fn() };
  const service = new ThemesService(repository, audit as unknown as AuditLogRepository);
  return {
    themes,
    media,
    theme,
    records,
    images,
    actorId,
    mediaQueries,
    updates,
    repository,
    service,
    controller: new ThemesController(service),
    adminController: new AdminThemesController(service),
  };
}

type Fixture = ReturnType<typeof setup>;

const readPaths = [
  {
    path: 'GET /themes',
    read: async ({ controller }: Fixture) => (await controller.list({})).items[0],
  },
  {
    path: 'GET /themes/:slug',
    read: ({ controller, theme }: Fixture) => controller.detail(theme.slug),
  },
  {
    path: 'GET /themes/:slug/related',
    read: async ({ controller, theme }: Fixture) => (await controller.related(theme.slug))[0],
  },
  {
    path: 'GET /admin/themes',
    read: async ({ adminController }: Fixture) => (await adminController.list({})).items[0],
  },
  {
    path: 'GET /admin/themes/:id',
    read: ({ adminController, theme }: Fixture) => adminController.detail(theme._id.toString()),
  },
];

describe('theme media response resolution', () => {
  it.each(readPaths)(
    'resolves stored image URLs and metadata for $path',
    async ({ read, path }) => {
      const fixture = setup();
      const { theme, images, media, mediaQueries, actorId } = fixture;
      // Related themes need a shared category; the query itself is covered separately.
      if (path.endsWith('/related')) theme.categoryIds = [new Types.ObjectId()];
      const result = JSON.parse(JSON.stringify(await read(fixture)));
      const [thumbnail, detail] = images.map((image) => image.toObject({ flattenObjectIds: true }));
      expect(result.thumbnail).toEqual(thumbnail);
      expect(result.thumbnail.url).toBe('https://placehold.co/1200x800/jpeg?text=Minimal%20Store');
      expect(result.gallery).toEqual([detail, thumbnail]);
      expect(result.seo).toEqual({
        title: 'Minimal Store',
        description: '',
        keywords: ['responsive'],
        ogImage: detail,
      });
      expect(result.createdBy).toBe(actorId);
      expect(result.fileId).toBe(theme.fileId!.toString());
      expect(result.tagIds).toEqual(theme.tagIds.map(String));
      expect(media.find).toHaveBeenCalledTimes(path.endsWith('/related') ? 2 : 1);
      for (const query of mediaQueries) {
        expect(query.getFilter()).toEqual({
          _id: { $in: images.map((image) => image._id.toString()) },
        });
        expect(query.cast(media)._id.$in[0]).toBeInstanceOf(Types.ObjectId);
      }
      expect(theme.thumbnail).toBeInstanceOf(Types.ObjectId);
      expect(theme.gallery[0]).toBeInstanceOf(Types.ObjectId);
      expect(theme.seo.ogImage).toBeInstanceOf(Types.ObjectId);
    },
  );

  it('batches shared image references across the entire page', async () => {
    const { repository, themes, records, images, media } = setup();
    records.push(
      new themes({
        name: 'Another',
        slug: 'another',
        thumbnail: images[1]._id,
        gallery: [images[0]._id],
      }),
    );
    const page = await repository.listPublic({});
    expect(page.items).toHaveLength(2);
    expect(page.items[1].thumbnail).toMatchObject({
      _id: images[1]._id.toString(),
      url: images[1].url,
    });
    expect(media.find).toHaveBeenCalledTimes(1);
    expect(media.find).toHaveBeenCalledWith({
      _id: { $in: images.map((image) => image._id.toString()) },
    });
  });

  it.each(['null', 'missing'] as const)(
    'returns null for %s single references and omits missing gallery media in order',
    async (kind) => {
      const { repository, theme, images } = setup();
      const missingId = new Types.ObjectId();
      theme.thumbnail = kind === 'null' ? null : missingId;
      theme.seo.ogImage = kind === 'null' ? null : missingId;
      theme.gallery = [images[1]._id, missingId, images[0]._id, missingId, images[1]._id];
      const result = await repository.findPublicBySlug(theme.slug);
      expect(result!.thumbnail).toBeNull();
      expect(result!.seo).toMatchObject({ title: 'Minimal Store', ogImage: null });
      expect((result!.gallery as { _id: string }[]).map((image) => image._id)).toEqual([
        images[1]._id.toString(),
        images[0]._id.toString(),
        images[1]._id.toString(),
      ]);
      expect(theme.gallery).toHaveLength(5);
    },
  );

  it('resolves an OG image when thumbnail and gallery are empty', async () => {
    const { repository, theme, images, media } = setup();
    theme.thumbnail = null;
    theme.gallery = [];
    const result = await repository.findById(theme._id.toString());
    expect(result!.seo).toMatchObject({
      ogImage: { _id: images[1]._id.toString(), url: images[1].url },
    });
    expect(media.find).toHaveBeenCalledWith({ _id: { $in: [images[1]._id.toString()] } });
  });

  it('skips media queries for empty references, empty pages, or missing themes', async () => {
    const { repository, theme, records, themes, media } = setup();
    theme.thumbnail = null;
    theme.gallery = [];
    theme.seo.ogImage = null;
    expect(await repository.findById(theme._id.toString())).toMatchObject({
      thumbnail: null,
      gallery: [],
      seo: { ogImage: null },
    });
    records.length = 0;
    expect((await repository.listPublic({})).items).toEqual([]);
    vi.mocked(themes.findOne).mockReturnValue({ exec: async () => null } as never);
    expect(await repository.findPublicBySlug('missing')).toBeNull();
    expect(await repository.findById(theme._id.toString())).toBeNull();
    expect(media.find).not.toHaveBeenCalled();
  });

  it('keeps ObjectId string inputs for create/update and resolves their responses', async () => {
    const { service, themes, theme, images, actorId, updates, media } = setup();
    const input = {
      name: theme.name,
      slug: theme.slug,
      thumbnail: images[0]._id.toString(),
      gallery: [images[1]._id.toString(), images[0]._id.toString()],
      seo: { ogImage: images[1]._id.toString() },
    };
    theme.status = 'draft';
    const created = await service.create(input, actorId, {});
    const updated = await service.update(theme._id.toString(), input, actorId, {});
    expect(themes.create).toHaveBeenCalledWith({
      ...input,
      createdBy: actorId,
      updatedBy: actorId,
    });
    expect(updates[0].getUpdate()).toEqual({ $set: { ...input, updatedBy: actorId } });
    expect(media.countDocuments).toHaveBeenCalledWith({
      _id: { $in: [...input.gallery, input.thumbnail, input.seo.ogImage] },
      type: 'image',
    });
    for (const result of [created, updated]) {
      expect(result.thumbnail).toMatchObject({ _id: input.thumbnail, url: images[0].url });
      expect(result.gallery).toHaveLength(2);
      expect(result.seo).toMatchObject({ ogImage: { _id: input.seo.ogImage, url: images[1].url } });
    }
    expect(typeof input.thumbnail).toBe('string');
    expect(theme.thumbnail).toBeInstanceOf(Types.ObjectId);
  });

  it('returns resolved media when publishing and when publishing again', async () => {
    const { service, theme, images, actorId } = setup();
    theme.status = 'draft';
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await service.publish(theme._id.toString(), actorId, {});
      expect(result.status).toBe('published');
      expect(result.thumbnail).toMatchObject({ _id: images[0]._id.toString(), url: images[0].url });
      expect(result.gallery).toHaveLength(2);
      expect(result.seo).toMatchObject({
        ogImage: { _id: images[1]._id.toString(), url: images[1].url },
      });
    }
  });
});

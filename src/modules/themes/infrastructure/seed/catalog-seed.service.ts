import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Category } from '../../../categories/infrastructure/persistence/mongoose/schemas/category.schema';
import { Media } from '../../../media/infrastructure/persistence/mongoose/schemas/media.schema';
import { Tag } from '../persistence/mongoose/schemas/tag.schema';
import { Theme } from '../persistence/mongoose/schemas/theme.schema';

export const DEMO_CATEGORIES = [
  {
    name: 'Ecommerce',
    slug: 'ecommerce',
    description: 'Online stores and product catalogs',
    order: 1,
  },
  { name: 'Business', slug: 'business', description: 'Company and service websites', order: 2 },
  {
    name: 'Portfolio',
    slug: 'portfolio',
    description: 'Personal and creative portfolios',
    order: 3,
  },
];

export const DEMO_THEMES = [
  {
    name: 'Minimal Store',
    slug: 'minimal-store',
    category: 'ecommerce',
    price: 2500000,
    isFeatured: true,
    shortDescription: 'A clean storefront for modern fashion brands.',
    techStack: ['Next.js', 'TailwindCSS'],
  },
  {
    name: 'Artisan Shop',
    slug: 'artisan-shop',
    category: 'ecommerce',
    price: 3200000,
    isFeatured: false,
    shortDescription: 'A warm product catalog for handmade goods.',
    techStack: ['Next.js', 'TailwindCSS'],
  },
  {
    name: 'Studio Business',
    slug: 'studio-business',
    category: 'business',
    price: 1800000,
    isFeatured: true,
    shortDescription: 'A professional website for agencies and service businesses.',
    techStack: ['React', 'TailwindCSS'],
  },
  {
    name: 'Creative Portfolio',
    slug: 'creative-portfolio',
    category: 'portfolio',
    price: 1500000,
    isFeatured: false,
    shortDescription: 'A visual portfolio for independent designers and creators.',
    techStack: ['Next.js', 'CSS'],
  },
];

@Injectable()
export class CatalogSeedService {
  private readonly logger = new Logger(CatalogSeedService.name);

  constructor(
    @InjectModel(Theme.name) private readonly themes: Model<Theme>,
    @InjectModel(Category.name) private readonly categories: Model<Category>,
    @InjectModel(Tag.name) private readonly tags: Model<Tag>,
    @InjectModel(Media.name) private readonly media: Model<Media>,
  ) {}

  async run(): Promise<void> {
    await Promise.all([
      this.themes.init(),
      this.categories.init(),
      this.tags.init(),
      this.media.init(),
    ]);
    const categories = new Map<string, string>();
    for (const input of DEMO_CATEGORIES) {
      const category = await this.categories
        .findOneAndUpdate(
          { slug: input.slug },
          { $setOnInsert: { ...input, status: 'active' } },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        )
        .exec();
      categories.set(input.slug, category!._id.toString());
    }
    const tag = await this.tags
      .findOneAndUpdate(
        { slug: 'responsive' },
        { $setOnInsert: { name: 'Responsive', slug: 'responsive' } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .exec();

    for (const { category, ...input } of DEMO_THEMES) {
      const key = `demo/${input.slug}.jpg`;
      const image = await this.media
        .findOneAndUpdate(
          { key },
          {
            $setOnInsert: {
              key,
              filename: `${input.slug}.jpg`,
              originalName: `${input.slug}.jpg`,
              mimeType: 'image/jpeg',
              size: 0,
              type: 'image',
              provider: 'r2',
              url: `https://placehold.co/1200x800/jpeg?text=${encodeURIComponent(input.name)}`,
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        )
        .exec();
      await this.themes
        .updateOne(
          { slug: input.slug },
          {
            $setOnInsert: {
              ...input,
              categoryIds: [categories.get(category)!],
              tagIds: [tag!._id],
              thumbnail: image!._id,
              gallery: [image!._id],
              demoUrl: `/xem-truoc/${input.slug}`,
              demoType: 'internal',
              description: `<p>${input.shortDescription}</p>`,
              currency: 'VND',
              status: 'published',
              publishedAt: new Date(),
              seo: {
                title: input.name,
                description: input.shortDescription,
                keywords: [category, 'responsive'],
                ogImage: image!._id,
              },
            },
          },
          { upsert: true, setDefaultsOnInsert: true },
        )
        .exec();
    }
    // Refresh derived counts without resetting edited content or resurrecting deleted themes.
    for (const id of categories.values()) {
      const themeCount = await this.themes.countDocuments({
        categoryIds: id,
        status: 'published',
        deletedAt: null,
      });
      await this.categories.updateOne({ _id: id }, { $set: { themeCount } });
    }
    const themeCount = await this.themes.countDocuments({
      tagIds: tag!._id,
      status: 'published',
      deletedAt: null,
    });
    await this.tags.updateOne({ _id: tag!._id }, { $set: { themeCount } });
    this.logger.log(
      'Demo catalog ensured: 3 categories, 4 theme slugs, responsive tag and URL media metadata. Existing content is preserved.',
    );
  }
}

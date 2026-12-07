import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AppModule } from '../app.module';
import {
  Category,
  CategorySchema,
} from '../modules/categories/infrastructure/persistence/mongoose/schemas/category.schema';
import {
  Media,
  MediaSchema,
} from '../modules/media/infrastructure/persistence/mongoose/schemas/media.schema';
import {
  Tag,
  TagSchema,
} from '../modules/themes/infrastructure/persistence/mongoose/schemas/tag.schema';
import {
  Theme,
  ThemeSchema,
} from '../modules/themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import { CatalogSeedService } from '../modules/themes/infrastructure/seed/catalog-seed.service';

@Module({
  imports: [
    AppModule,
    MongooseModule.forFeature([
      { name: Theme.name, schema: ThemeSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Tag.name, schema: TagSchema },
      { name: Media.name, schema: MediaSchema },
    ]),
  ],
  providers: [CatalogSeedService],
})
export class SeedModule {}

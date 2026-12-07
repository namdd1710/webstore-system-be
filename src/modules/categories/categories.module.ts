import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import {
  Theme,
  ThemeSchema,
} from '../themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import {
  Media,
  MediaSchema,
} from '../media/infrastructure/persistence/mongoose/schemas/media.schema';
import { CategoryRepository } from './application/category.repository';
import { CategoriesService } from './application/categories.service';
import { MongooseCategoryRepository } from './infrastructure/persistence/mongoose/mongoose-category.repository';
import {
  Category,
  CategorySchema,
} from './infrastructure/persistence/mongoose/schemas/category.schema';
import {
  AdminCategoriesController,
  CategoriesController,
} from './presentation/http/categories.controller';

@Module({
  imports: [
    AuditModule,
    AuthModule,
    RbacModule,
    MongooseModule.forFeature([
      { name: Category.name, schema: CategorySchema },
      { name: Theme.name, schema: ThemeSchema },
      { name: Media.name, schema: MediaSchema },
    ]),
  ],
  controllers: [CategoriesController, AdminCategoriesController],
  providers: [
    CategoriesService,
    { provide: CategoryRepository, useClass: MongooseCategoryRepository },
  ],
})
export class CategoriesModule {}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import {
  Category,
  CategorySchema,
} from '../categories/infrastructure/persistence/mongoose/schemas/category.schema';
import {
  Media,
  MediaSchema,
} from '../media/infrastructure/persistence/mongoose/schemas/media.schema';
import { ThemeRepository } from './application/theme.repository';
import { ThemesService } from './application/themes.service';
import { MongooseThemeRepository } from './infrastructure/persistence/mongoose/mongoose-theme.repository';
import { Theme, ThemeSchema } from './infrastructure/persistence/mongoose/schemas/theme.schema';
import { Tag, TagSchema } from './infrastructure/persistence/mongoose/schemas/tag.schema';
import { AdminThemesController, ThemesController } from './presentation/http/themes.controller';

@Module({
  imports: [
    AuditModule,
    AuthModule,
    RbacModule,
    MongooseModule.forFeature([
      { name: Theme.name, schema: ThemeSchema },
      { name: Tag.name, schema: TagSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Media.name, schema: MediaSchema },
    ]),
  ],
  controllers: [ThemesController, AdminThemesController],
  providers: [ThemesService, { provide: ThemeRepository, useClass: MongooseThemeRepository }],
})
export class ThemesModule {}

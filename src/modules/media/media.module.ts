import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { MediaRepository } from './application/media.repository';
import { MediaService } from './application/media.service';
import { MediaStorage } from './application/media.storage';
import { MongooseMediaRepository } from './infrastructure/persistence/mongoose/mongoose-media.repository';
import { Media, MediaSchema } from './infrastructure/persistence/mongoose/schemas/media.schema';
import { R2MediaStorage } from './infrastructure/storage/r2-media.storage';
import { MediaController } from './presentation/http/media.controller';

@Module({
  imports: [
    AuditModule,
    AuthModule,
    RbacModule,
    MongooseModule.forFeature([{ name: Media.name, schema: MediaSchema }]),
  ],
  controllers: [MediaController],
  providers: [
    MediaService,
    { provide: MediaRepository, useClass: MongooseMediaRepository },
    { provide: MediaStorage, useClass: R2MediaStorage },
  ],
})
export class MediaModule {}

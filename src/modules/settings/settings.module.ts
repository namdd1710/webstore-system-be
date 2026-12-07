import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { SettingRepository } from './application/setting.repository';
import { SettingsService } from './application/settings.service';
import { MongooseSettingRepository } from './infrastructure/persistence/mongoose/mongoose-setting.repository';
import {
  Setting,
  SettingSchema,
} from './infrastructure/persistence/mongoose/schemas/setting.schema';
import { SettingsSeedService } from './infrastructure/seed/settings-seed.service';
import {
  AdminSettingsController,
  SettingsController,
} from './presentation/http/settings.controller';

@Module({
  imports: [
    AuditModule,
    AuthModule,
    RbacModule,
    MongooseModule.forFeature([{ name: Setting.name, schema: SettingSchema }]),
  ],
  controllers: [SettingsController, AdminSettingsController],
  providers: [
    SettingsService,
    SettingsSeedService,
    { provide: SettingRepository, useClass: MongooseSettingRepository },
  ],
  exports: [SettingsSeedService],
})
export class SettingsModule {}

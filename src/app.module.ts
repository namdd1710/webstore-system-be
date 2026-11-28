import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminUsersModule } from './modules/admin-users/admin-users.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ContactRequestsModule } from './modules/contact-requests/contact-requests.module';
import { MediaModule } from './modules/media/media.module';
import { OrderRequestsModule } from './modules/order-requests/order-requests.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { SettingsModule } from './modules/settings/settings.module';
import { ThemesModule } from './modules/themes/themes.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env'] }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI', 'mongodb://localhost:27017/webstore?replicaSet=rs0'),
        serverSelectionTimeoutMS: 5000,
      }),
    }),
    HealthModule,
    AuthModule,
    AdminUsersModule,
    RbacModule,
    ThemesModule,
    CategoriesModule,
    MediaModule,
    OrderRequestsModule,
    ContactRequestsModule,
    SettingsModule,
    AuditModule,
  ],
})
export class AppModule {}

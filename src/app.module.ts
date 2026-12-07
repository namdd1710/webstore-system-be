import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongoDatabaseModule } from './infrastructure/persistence/mongoose/mongo-database.module';
import { AdminUsersHttpModule } from './modules/admin-users/admin-users-http.module';
import { AdminUsersModule } from './modules/admin-users/admin-users.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuditHttpModule } from './modules/audit/audit-http.module';
import { AuthModule } from './modules/auth/auth.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ContactRequestsModule } from './modules/contact-requests/contact-requests.module';
import { MediaModule } from './modules/media/media.module';
import { OrderRequestsModule } from './modules/order-requests/order-requests.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { SettingsModule } from './modules/settings/settings.module';
import { ThemesModule } from './modules/themes/themes.module';
import { HealthModule } from './modules/health/health.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env'] }),
    MongoDatabaseModule,
    HealthModule,
    AuthModule,
    AdminUsersModule,
    RbacModule,
    AdminUsersHttpModule,
    ThemesModule,
    CategoriesModule,
    MediaModule,
    OrderRequestsModule,
    ContactRequestsModule,
    SettingsModule,
    AuditModule,
    AuditHttpModule,
    DashboardModule,
  ],
})
export class AppModule {}

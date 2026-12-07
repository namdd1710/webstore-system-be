import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import {
  ContactRequest,
  ContactRequestSchema,
} from '../contact-requests/infrastructure/persistence/mongoose/schemas/contact-request.schema';
import {
  OrderRequest,
  OrderRequestSchema,
} from '../order-requests/infrastructure/persistence/mongoose/schemas/order-request.schema';
import { RbacModule } from '../rbac/rbac.module';
import {
  Theme,
  ThemeSchema,
} from '../themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import { DashboardService } from './application/dashboard.service';
import { DashboardRepository } from './application/dashboard.repository';
import { MongooseDashboardRepository } from './infrastructure/persistence/mongoose/mongoose-dashboard.repository';
import { DashboardController } from './presentation/http/dashboard.controller';

@Module({
  imports: [
    AuthModule,
    RbacModule,
    MongooseModule.forFeature([
      { name: Theme.name, schema: ThemeSchema },
      { name: OrderRequest.name, schema: OrderRequestSchema },
      { name: ContactRequest.name, schema: ContactRequestSchema },
    ]),
  ],
  controllers: [DashboardController],
  providers: [
    DashboardService,
    { provide: DashboardRepository, useClass: MongooseDashboardRepository },
  ],
})
export class DashboardModule {}

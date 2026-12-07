import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RateLimitModule } from '../../common/rate-limit/rate-limit.module';
import { MailModule } from '../../common/mail/mail.module';
import {
  AdminUser,
  AdminUserSchema,
} from '../admin-users/infrastructure/persistence/mongoose/schemas/admin-user.schema';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import {
  Theme,
  ThemeSchema,
} from '../themes/infrastructure/persistence/mongoose/schemas/theme.schema';
import { OrderRequestRepository } from './application/order-request.repository';
import { OrderRequestsService } from './application/order-requests.service';
import { MongooseOrderRequestRepository } from './infrastructure/persistence/mongoose/mongoose-order-request.repository';
import {
  OrderRequest,
  OrderRequestSchema,
} from './infrastructure/persistence/mongoose/schemas/order-request.schema';
import {
  AdminOrderRequestsController,
  OrderRequestsController,
} from './presentation/http/order-requests.controller';

@Module({
  imports: [
    AuditModule,
    AuthModule,
    RbacModule,
    RateLimitModule,
    MailModule,
    MongooseModule.forFeature([
      { name: OrderRequest.name, schema: OrderRequestSchema },
      { name: Theme.name, schema: ThemeSchema },
      { name: AdminUser.name, schema: AdminUserSchema },
    ]),
  ],
  controllers: [OrderRequestsController, AdminOrderRequestsController],
  providers: [
    OrderRequestsService,
    { provide: OrderRequestRepository, useClass: MongooseOrderRequestRepository },
  ],
})
export class OrderRequestsModule {}

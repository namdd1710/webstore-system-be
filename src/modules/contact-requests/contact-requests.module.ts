import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MailModule } from '../../common/mail/mail.module';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { ContactRequestRepository } from './application/contact-request.repository';
import { ContactRequestsService } from './application/contact-requests.service';
import { MongooseContactRequestRepository } from './infrastructure/persistence/mongoose/mongoose-contact-request.repository';
import {
  ContactRequest,
  ContactRequestSchema,
} from './infrastructure/persistence/mongoose/schemas/contact-request.schema';
import {
  AdminContactRequestsController,
  ContactRequestsController,
} from './presentation/http/contact-requests.controller';

@Module({
  imports: [
    AuditModule,
    AuthModule,
    RbacModule,
    MailModule,
    MongooseModule.forFeature([{ name: ContactRequest.name, schema: ContactRequestSchema }]),
  ],
  controllers: [ContactRequestsController, AdminContactRequestsController],
  providers: [
    ContactRequestsService,
    { provide: ContactRequestRepository, useClass: MongooseContactRequestRepository },
  ],
})
export class ContactRequestsModule {}

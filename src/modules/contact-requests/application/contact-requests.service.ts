import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { RequestContext } from '../../../common/http/request-context';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import {
  ContactRequestListQuery,
  ContactRequestRecord,
  CreateContactRequestInput,
  UpdateContactRequestInput,
} from '../domain/contact-request';
import { ContactRequestRepository } from './contact-request.repository';

@Injectable()
export class ContactRequestsService {
  private readonly logger = new Logger(ContactRequestsService.name);

  constructor(
    private readonly requests: ContactRequestRepository,
    private readonly audit: AuditLogRepository,
  ) {}

  async create(
    input: CreateContactRequestInput,
    context: RequestContext,
  ): Promise<ContactRequestRecord> {
    const request = await this.requests.create({
      name: input.name,
      email: input.email,
      phone: input.phone ?? '',
      subject: input.subject ?? '',
      message: input.message,
      status: 'new',
      adminNote: '',
      ipAddress: context.ipAddress ?? '',
    });
    this.logger.log(`New contact request ${request._id}; email notification stub`);
    return request;
  }

  list(query: ContactRequestListQuery) {
    return this.requests.list(query);
  }

  async get(id: string): Promise<ContactRequestRecord> {
    const request = await this.requests.findById(id);
    if (!request) throw new NotFoundException('Contact request not found');
    return request;
  }

  async update(
    id: string,
    input: UpdateContactRequestInput,
    actorId: string,
    context: RequestContext,
  ): Promise<ContactRequestRecord> {
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const before = await this.get(id);
    const update: Partial<ContactRequestRecord> = {};
    if (input.status !== undefined) update.status = input.status;
    if (input.adminNote !== undefined) update.adminNote = input.adminNote;
    const after = await this.requests.update(id, update);
    if (!after) throw new NotFoundException('Contact request not found');
    await this.audit.log({
      userId: actorId,
      action: 'contact_request.update',
      resource: 'contact_request',
      resourceId: id,
      changes: { before, after },
      ...context,
    });
    return after;
  }
}

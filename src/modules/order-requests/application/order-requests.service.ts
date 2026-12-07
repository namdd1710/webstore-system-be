import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomInt } from 'node:crypto';
import type { RequestContext } from '../../../common/http/request-context';
import { MailService } from '../../../common/mail/mail.service';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import {
  canTransitionOrderRequest,
  CreateOrderRequestInput,
  formatOrderRequestCode,
  OrderRequestListQuery,
  OrderRequestRecord,
  OrderRequestStatus,
  UpdateOrderRequestInput,
} from '../domain/order-request';
import { OrderRequestRepository } from './order-request.repository';

@Injectable()
export class OrderRequestsService {
  constructor(
    private readonly requests: OrderRequestRepository,
    private readonly audit: AuditLogRepository,
    private readonly mail: MailService,
  ) {}

  async create(
    input: CreateOrderRequestInput,
    context: RequestContext,
  ): Promise<OrderRequestRecord> {
    const theme =
      input.themeId || input.themeSlug
        ? await this.requests.findPublishedThemeSnapshot({
            themeId: input.themeId,
            themeSlug: input.themeSlug,
          })
        : null;
    if ((input.themeId || input.themeSlug) && !theme) {
      throw new BadRequestException(
        'themeId and themeSlug must reference the same published theme when supplied',
      );
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const code = formatOrderRequestCode(new Date(), randomInt(0, 10_000));
      try {
        const request = await this.requests.create({
          customer: input.customer,
          code,
          themeId: theme?.themeId ?? null,
          themeName: theme?.themeName ?? '',
          themeSlug: theme?.themeSlug ?? '',
          budget: input.budget ?? null,
          timeline: input.timeline ?? '',
          message: input.message ?? '',
          status: 'new',
          adminNote: '',
          assignedToId: null,
          contactedAt: null,
          quotedAt: null,
          convertedAt: null,
          rejectedAt: null,
          source: input.source ?? (theme ? 'theme_detail' : 'contact_page'),
          ipAddress: context.ipAddress ?? '',
          userAgent: context.userAgent ?? '',
        });
        await this.mail.sendRequestNotification({
          fallbackMessage: `[email stub] New order request ${request.code}: notify admin and customer`,
          admin: {
            subject: `New order request ${request.code}`,
            text: [
              `New order request ${request.code}`,
              `Customer: ${request.customer.name}`,
              `Email: ${request.customer.email}`,
              `Phone: ${request.customer.phone}`,
              `Theme: ${request.themeName || '(none)'}`,
              `Theme slug: ${request.themeSlug || '(none)'}`,
              `Budget: ${request.budget ?? '(not provided)'}`,
              `Timeline: ${request.timeline || '(not provided)'}`,
              `Message: ${request.message || '(not provided)'}`,
            ].join('\n'),
          },
          ...(request.customer.email
            ? {
                customer: {
                  email: request.customer.email,
                  subject: `We received your order request ${request.code}`,
                  text: [
                    `Hi ${request.customer.name},`,
                    '',
                    `We received your order request ${request.code}. Our team will be in touch soon.`,
                  ].join('\n'),
                },
              }
            : {}),
        });
        return request;
      } catch (error) {
        if (!this.isCodeCollision(error)) throw error;
      }
    }
    throw new ConflictException('Could not generate a unique order request code');
  }

  list(query: OrderRequestListQuery) {
    return this.requests.list(query);
  }

  async get(id: string): Promise<OrderRequestRecord> {
    const request = await this.requests.findById(id);
    if (!request) throw new NotFoundException('Order request not found');
    return request;
  }

  async update(
    id: string,
    input: UpdateOrderRequestInput,
    actorId: string,
    context: RequestContext,
  ): Promise<OrderRequestRecord> {
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const before = await this.get(id);
    const update: Partial<OrderRequestRecord> = { ...input };
    if (input.status && input.status !== before.status) {
      if (!canTransitionOrderRequest(before.status, input.status)) {
        throw new BadRequestException(
          `Cannot change order request status from ${before.status} to ${input.status}`,
        );
      }
      const changedAt = new Date();
      this.setStatusTimestamp(update, input.status, changedAt);
    }
    const after = await this.requests.update(id, update, before.status);
    if (!after) {
      await this.get(id);
      throw new ConflictException('Order request status changed; reload before updating');
    }
    await this.audit.log({
      userId: actorId,
      action:
        input.status && input.status !== before.status
          ? 'order_request.status_change'
          : 'order_request.update',
      resource: 'order_request',
      resourceId: id,
      changes: { before, after },
      ...context,
    });
    return after;
  }

  async remove(id: string, actorId: string, context: RequestContext): Promise<void> {
    const before = await this.get(id);
    if (!(await this.requests.delete(id))) throw new NotFoundException('Order request not found');
    await this.audit.log({
      userId: actorId,
      action: 'order_request.delete',
      resource: 'order_request',
      resourceId: id,
      changes: { before, after: null },
      ...context,
    });
  }

  private setStatusTimestamp(
    update: Partial<OrderRequestRecord>,
    status: OrderRequestStatus,
    at: Date,
  ): void {
    if (status === 'contacted') update.contactedAt = at;
    if (status === 'quoted') update.quotedAt = at;
    if (status === 'converted') update.convertedAt = at;
    if (status === 'rejected') update.rejectedAt = at;
  }

  private isCodeCollision(error: unknown): boolean {
    if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 11000)
      return false;
    const keyPattern = 'keyPattern' in error ? error.keyPattern : undefined;
    return (
      !keyPattern || (typeof keyPattern === 'object' && keyPattern !== null && 'code' in keyPattern)
    );
  }
}

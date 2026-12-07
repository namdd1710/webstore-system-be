import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import {
  AuthenticatedAdmin,
  CurrentUser,
} from '../../../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../../../common/decorators/require-permissions.decorator';
import { JwtGuard } from '../../../../common/guards/jwt.guard';
import { PermissionGuard } from '../../../../common/guards/permission.guard';
import { requestContext } from '../../../../common/http/request-context';
import {
  ORDER_REQUEST_RATE_LIMIT,
  RateLimit,
  RateLimitGuard,
} from '../../../../common/rate-limit/rate-limit.guard';
import { ObjectIdPipe } from '../../../../common/pipes/object-id.pipe';
import { OrderRequestsService } from '../../application/order-requests.service';
import {
  CreateOrderRequestDto,
  ListOrderRequestsDto,
  OrderRequestPageResponseDto,
  OrderRequestResponseDto,
  OrderRequestSubmissionResponseDto,
  UpdateOrderRequestDto,
} from './dto/order-request.dto';

@ApiTags('Order requests')
@Controller('order-requests')
export class OrderRequestsController {
  constructor(private readonly requests: OrderRequestsService) {}

  @Post()
  @UseGuards(RateLimitGuard)
  @RateLimit(ORDER_REQUEST_RATE_LIMIT)
  @ApiCreatedResponse({ type: OrderRequestSubmissionResponseDto })
  @ApiTooManyRequestsResponse({
    description: '3 attempts per hour per IP; Retry-After header is seconds',
  })
  @ApiOperation({
    summary: 'Submit an order request; limited to 3 per hour per IP',
    description:
      'The optional reCAPTCHA token is accepted but is not checked in local development.',
  })
  async create(@Body() input: CreateOrderRequestDto, @Req() req: Request) {
    const { _id, code, status, createdAt } = await this.requests.create(input, requestContext(req));
    return { _id, code, status, createdAt };
  }
}

@ApiTags('Admin order requests')
@ApiBearerAuth()
@Controller('admin/order-requests')
@UseGuards(JwtGuard, PermissionGuard)
export class AdminOrderRequestsController {
  constructor(private readonly requests: OrderRequestsService) {}

  @Get()
  @RequirePermissions('order_request:read')
  @ApiOkResponse({ type: OrderRequestPageResponseDto })
  @ApiOperation({ summary: 'List order requests, optionally filtered by status or search term' })
  list(@Query() query: ListOrderRequestsDto) {
    return this.requests.list(query);
  }

  @Get(':id')
  @RequirePermissions('order_request:read')
  @ApiOkResponse({ type: OrderRequestResponseDto })
  get(@Param('id', ObjectIdPipe) id: string) {
    return this.requests.get(id);
  }

  @Patch(':id')
  @RequirePermissions('order_request:update')
  @ApiOkResponse({ type: OrderRequestResponseDto })
  @ApiOperation({ summary: 'Update lead status, note, or assignment; status changes are audited' })
  update(
    @Param('id', ObjectIdPipe) id: string,
    @Body() input: UpdateOrderRequestDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.requests.update(id, input, user.id, requestContext(req));
  }

  @Delete(':id')
  @RequirePermissions('order_request:delete')
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(
    @Param('id', ObjectIdPipe) id: string,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.requests.remove(id, user.id, requestContext(req));
  }
}

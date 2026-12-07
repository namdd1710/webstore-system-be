import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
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
import { ObjectIdPipe } from '../../../../common/pipes/object-id.pipe';
import { ContactRequestsService } from '../../application/contact-requests.service';
import {
  ContactRequestPageResponseDto,
  ContactRequestResponseDto,
  ContactRequestSubmissionResponseDto,
  CreateContactRequestDto,
  ListContactRequestsDto,
  UpdateContactRequestDto,
} from './dto/contact-request.dto';

@ApiTags('Contact requests')
@Controller('contact-requests')
export class ContactRequestsController {
  constructor(private readonly requests: ContactRequestsService) {}

  @Post()
  @ApiCreatedResponse({ type: ContactRequestSubmissionResponseDto })
  @ApiOperation({
    description:
      'The optional reCAPTCHA token is accepted but is not checked in local development.',
  })
  async create(@Body() input: CreateContactRequestDto, @Req() req: Request) {
    const { _id, status, createdAt } = await this.requests.create(input, requestContext(req));
    return { _id, status, createdAt };
  }
}

@ApiTags('Admin contact requests')
@ApiBearerAuth()
@Controller('admin/contact-requests')
@UseGuards(JwtGuard, PermissionGuard)
export class AdminContactRequestsController {
  constructor(private readonly requests: ContactRequestsService) {}

  @Get()
  @RequirePermissions('contact_request:read')
  @ApiOkResponse({ type: ContactRequestPageResponseDto })
  list(@Query() query: ListContactRequestsDto) {
    return this.requests.list(query);
  }

  @Get(':id')
  @RequirePermissions('contact_request:read')
  @ApiOkResponse({ type: ContactRequestResponseDto })
  get(@Param('id', ObjectIdPipe) id: string) {
    return this.requests.get(id);
  }

  @Patch(':id')
  @RequirePermissions('contact_request:update')
  @ApiOkResponse({ type: ContactRequestResponseDto })
  update(
    @Param('id', ObjectIdPipe) id: string,
    @Body() input: UpdateContactRequestDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.requests.update(id, input, user.id, requestContext(req));
  }
}

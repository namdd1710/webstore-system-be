import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  AuthenticatedAdmin,
  CurrentUser,
} from '../../../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../../../common/decorators/require-permissions.decorator';
import { JwtGuard } from '../../../../common/guards/jwt.guard';
import { requestContext } from '../../../../common/http/request-context';
import { ObjectIdPipe } from '../../../../common/pipes/object-id.pipe';
import { PermissionGuard } from '../../../rbac/presentation/http/permission.guard';
import { AdminUsersService } from '../../application/admin-users.service';
import { CreateAdminUserDto, UpdateAdminUserDto } from './dto/admin-user.dto';

@ApiTags('Admin users')
@ApiBearerAuth()
@Controller('admin/users')
@UseGuards(JwtGuard, PermissionGuard)
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  @RequirePermissions('user:read')
  @ApiOperation({ summary: 'List admin users' })
  list() {
    return this.users.list();
  }

  @Post()
  @RequirePermissions('user:create')
  @ApiOperation({ summary: 'Create an admin user' })
  create(
    @Body() input: CreateAdminUserDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.users.create(input, user.id, requestContext(req));
  }

  @Patch(':id')
  @RequirePermissions('user:update')
  @ApiOperation({ summary: 'Update an admin user' })
  update(
    @Param('id', ObjectIdPipe) id: string,
    @Body() input: UpdateAdminUserDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.users.update(id, input, user.id, requestContext(req));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @RequirePermissions('user:delete')
  @ApiOperation({ summary: 'Delete an admin user' })
  remove(
    @Param('id', ObjectIdPipe) id: string,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.users.remove(id, user.id, requestContext(req));
  }
}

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
import { RbacService } from '../../application/rbac.service';
import { PermissionGuard } from './permission.guard';
import { CreateRoleDto, UpdateRoleDto } from './dto/role.dto';

@ApiTags('RBAC')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtGuard, PermissionGuard)
@RequirePermissions('role:manage')
export class RbacController {
  constructor(private readonly rbac: RbacService) {}

  @Get('permissions')
  @ApiOperation({ summary: 'List permissions sorted by group and order' })
  permissions() {
    return this.rbac.listPermissions();
  }

  @Get('roles')
  @ApiOperation({ summary: 'List roles with populated permissionIds' })
  roles() {
    return this.rbac.listRoles();
  }

  @Get('roles/:id')
  role(@Param('id', ObjectIdPipe) id: string) {
    return this.rbac.getRole(id);
  }

  @Post('roles')
  create(
    @Body() input: CreateRoleDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.rbac.createRole(input, user.id, requestContext(req));
  }

  @Patch('roles/:id')
  update(
    @Param('id', ObjectIdPipe) id: string,
    @Body() input: UpdateRoleDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.rbac.updateRole(id, input, user.id, requestContext(req));
  }

  @Delete('roles/:id')
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(
    @Param('id', ObjectIdPipe) id: string,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.rbac.deleteRole(id, user.id, requestContext(req));
  }
}

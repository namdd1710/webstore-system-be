import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  AuthenticatedAdmin,
  CurrentUser,
} from '../../../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../../../common/decorators/require-permissions.decorator';
import { JwtGuard } from '../../../../common/guards/jwt.guard';
import { PermissionGuard } from '../../../../common/guards/permission.guard';
import { requestContext } from '../../../../common/http/request-context';
import { SettingsService } from '../../application/settings.service';
import {
  PublicSettingsResponseDto,
  SettingResponseDto,
  UpdateSettingsDto,
} from './dto/setting.dto';

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('public')
  @ApiOkResponse({ type: PublicSettingsResponseDto })
  @ApiOperation({ summary: 'Read public site name, hotline, and email settings' })
  getPublic() {
    return this.settings.getPublic();
  }
}

@ApiTags('Admin settings')
@ApiBearerAuth()
@Controller('admin/settings')
@UseGuards(JwtGuard, PermissionGuard)
@RequirePermissions('setting:manage')
export class AdminSettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @ApiOkResponse({ type: [SettingResponseDto] })
  list() {
    return this.settings.listAdmin();
  }

  @Patch()
  @ApiOkResponse({ type: [SettingResponseDto] })
  @ApiOperation({ summary: 'Create or update settings by key; each change is audited' })
  update(
    @Body() input: UpdateSettingsDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.settings.update(input.settings, user.id, requestContext(req));
  }
}

import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../../../common/decorators/require-permissions.decorator';
import { JwtGuard } from '../../../../common/guards/jwt.guard';
import { PermissionGuard } from '../../../../common/guards/permission.guard';
import { DashboardService } from '../../application/dashboard.service';

@ApiTags('Admin dashboard')
@ApiBearerAuth()
@Controller('admin/dashboard')
@UseGuards(JwtGuard, PermissionGuard)
@RequirePermissions('dashboard:read')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('stats')
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        themes: { type: 'number' },
        newLeads: { type: 'number' },
        contacts: { type: 'number' },
      },
    },
  })
  @ApiOperation({ summary: 'Count themes, new order requests, and contact requests' })
  stats() {
    return this.dashboard.stats();
  }
}

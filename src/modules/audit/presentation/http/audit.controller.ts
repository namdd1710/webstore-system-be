import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../../../common/decorators/require-permissions.decorator';
import { JwtGuard } from '../../../../common/guards/jwt.guard';
import { PermissionGuard } from '../../../../common/guards/permission.guard';
import { AuditService } from '../../application/audit.service';
import { AuditLogPageResponseDto, ListAuditLogsDto } from './dto/audit-log.dto';

@ApiTags('Admin audit logs')
@ApiBearerAuth()
@Controller('admin/audit-logs')
@UseGuards(JwtGuard, PermissionGuard)
@RequirePermissions('audit:read')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @ApiOkResponse({ type: AuditLogPageResponseDto })
  @ApiOperation({ summary: 'List audit entries in reverse chronological order' })
  list(@Query() query: ListAuditLogsDto) {
    return this.audit.list(query);
  }
}

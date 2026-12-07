import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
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
import { MediaService } from '../../application/media.service';
import { MediaResponseDto, UploadMediaDto } from './dto/media.dto';

@ApiTags('Admin media')
@ApiBearerAuth()
@Controller('admin/media')
@UseGuards(JwtGuard, PermissionGuard)
@RequirePermissions('media:manage')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('upload')
  @ApiCreatedResponse({ type: MediaResponseDto })
  @ApiConsumes('application/json')
  @ApiOperation({
    summary: 'Register local/URL media metadata (upload stub)',
    description:
      'Accepts JSON metadata only; no bytes are transferred to R2/S3. provider keeps the intended storage provider from the brief. url must refer to an existing image or file.',
  })
  upload(
    @Body() input: UploadMediaDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.media.upload({ ...input }, user.id, requestContext(req));
  }
}

import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiOperation,
  ApiTags,
  getSchemaPath,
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
import { MediaResponseDto, UploadMediaDto, UploadMediaFileDto } from './dto/media.dto';

@ApiTags('Admin media')
@ApiBearerAuth()
@Controller('admin/media')
@UseGuards(JwtGuard, PermissionGuard)
@RequirePermissions('media:manage')
export class MediaController {
  private readonly validation = new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  });

  constructor(private readonly media: MediaService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 100 * 1024 * 1024 } }))
  @ApiCreatedResponse({ type: MediaResponseDto })
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiExtraModels(UploadMediaDto, UploadMediaFileDto)
  @ApiBody({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(UploadMediaDto) },
        {
          allOf: [
            { $ref: getSchemaPath(UploadMediaFileDto) },
            {
              type: 'object',
              required: ['file'],
              properties: { file: { type: 'string', format: 'binary' } },
            },
          ],
        },
      ],
    },
  })
  @ApiOperation({
    summary: 'Upload media to R2 or register JSON metadata when R2 is not configured',
    description:
      'With complete R2 configuration, send a multipart file with optional type=image|file. The server generates the storage key and public URL. Otherwise, send JSON metadata for an existing image or file; no storage requests are made.',
  })
  async upload(
    @Body() input: unknown,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (this.media.fileUploadsEnabled) {
      if (!file)
        throw new BadRequestException('A multipart file is required when R2 is configured');
      const metadata: UploadMediaFileDto = await this.validation.transform(input, {
        type: 'body',
        metatype: UploadMediaFileDto,
      });
      return this.media.uploadFile(
        { originalName: file.originalname, mimeType: file.mimetype, buffer: file.buffer },
        metadata.type,
        user.id,
        requestContext(req),
      );
    }

    if (file) {
      throw new BadRequestException('File uploads require R2 configuration; send JSON metadata');
    }
    const metadata: UploadMediaDto = await this.validation.transform(input, {
      type: 'body',
      metatype: UploadMediaDto,
    });
    return this.media.upload({ ...metadata }, user.id, requestContext(req));
  }
}

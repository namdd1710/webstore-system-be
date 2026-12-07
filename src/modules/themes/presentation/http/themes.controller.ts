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
import { ThemesService } from '../../application/themes.service';
import {
  CreateThemeDto,
  ListThemesDto,
  ThemePageResponseDto,
  ThemeResponseDto,
  UpdateThemeDto,
} from './dto/theme.dto';

@ApiTags('Themes')
@Controller('themes')
export class ThemesController {
  constructor(private readonly themes: ThemesService) {}

  @Get()
  @ApiOkResponse({ type: ThemePageResponseDto })
  @ApiOperation({
    summary: 'List published themes with text search, filters, sorting and pagination',
    description:
      'Always excludes soft-deleted themes. status and includeDeleted are ignored for public requests.',
  })
  list(@Query() query: ListThemesDto) {
    return this.themes.listPublic(query);
  }

  @Get(':slug/related')
  @ApiOkResponse({ type: [ThemeResponseDto] })
  @ApiOperation({ summary: 'Up to four published themes sharing a category' })
  related(@Param('slug') slug: string) {
    return this.themes.related(slug);
  }

  @Get(':slug')
  @ApiOkResponse({ type: ThemeResponseDto })
  @ApiOperation({ summary: 'Find a published theme by slug' })
  detail(@Param('slug') slug: string) {
    return this.themes.getPublic(slug);
  }
}

@ApiTags('Admin themes')
@ApiBearerAuth()
@Controller('admin/themes')
@UseGuards(JwtGuard, PermissionGuard)
export class AdminThemesController {
  constructor(private readonly themes: ThemesService) {}

  @Get()
  @ApiOkResponse({ type: ThemePageResponseDto })
  @RequirePermissions('theme:read')
  @ApiOperation({ summary: 'List themes; includeDeleted=true includes soft-deleted records' })
  list(@Query() query: ListThemesDto) {
    return this.themes.listAdmin(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: ThemeResponseDto })
  @RequirePermissions('theme:read')
  @ApiOperation({ summary: 'Read a nondeleted theme by ObjectId' })
  detail(@Param('id', ObjectIdPipe) id: string) {
    return this.themes.getAdmin(id);
  }

  @Post()
  @ApiCreatedResponse({ type: ThemeResponseDto })
  @RequirePermissions('theme:create')
  @ApiOperation({ summary: 'Create a draft theme' })
  create(
    @Body() input: CreateThemeDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.themes.create({ ...input }, user.id, requestContext(req));
  }

  @Patch(':id')
  @ApiOkResponse({ type: ThemeResponseDto })
  @RequirePermissions('theme:update')
  @ApiOperation({ summary: 'Update theme fields; publishing requires theme:publish' })
  update(
    @Param('id', ObjectIdPipe) id: string,
    @Body() input: UpdateThemeDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.themes.update(id, { ...input }, user.id, requestContext(req));
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermissions('theme:delete')
  @ApiNoContentResponse()
  @ApiOperation({ summary: 'Soft-delete a theme using deletedAt' })
  remove(
    @Param('id', ObjectIdPipe) id: string,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.themes.remove(id, user.id, requestContext(req));
  }

  @Post(':id/publish')
  @ApiOkResponse({ type: ThemeResponseDto })
  @HttpCode(200)
  @RequirePermissions('theme:publish')
  @ApiOperation({ summary: 'Publish a nondeleted theme and set publishedAt' })
  publish(
    @Param('id', ObjectIdPipe) id: string,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.themes.publish(id, user.id, requestContext(req));
  }
}

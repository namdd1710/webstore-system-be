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
import { CategoriesService } from '../../application/categories.service';
import { CategoryResponseDto, CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOkResponse({ type: [CategoryResponseDto] })
  @ApiOperation({ summary: 'List active categories sorted by order and name' })
  list() {
    return this.categories.listPublic();
  }
}

@ApiTags('Admin categories')
@ApiBearerAuth()
@Controller('admin/categories')
@UseGuards(JwtGuard, PermissionGuard)
@RequirePermissions('category:manage')
export class AdminCategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOkResponse({ type: [CategoryResponseDto] })
  @ApiOperation({ summary: 'List all categories including inactive categories' })
  list() {
    return this.categories.listAdmin();
  }

  @Get(':id')
  @ApiOkResponse({ type: CategoryResponseDto })
  @ApiOperation({ summary: 'Read a category by ObjectId' })
  detail(@Param('id', ObjectIdPipe) id: string) {
    return this.categories.getAdmin(id);
  }

  @Post()
  @ApiCreatedResponse({ type: CategoryResponseDto })
  @ApiOperation({ summary: 'Create a category' })
  create(
    @Body() input: CreateCategoryDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.categories.create({ ...input }, user.id, requestContext(req));
  }

  @Patch(':id')
  @ApiOkResponse({ type: CategoryResponseDto })
  @ApiOperation({ summary: 'Update a category' })
  update(
    @Param('id', ObjectIdPipe) id: string,
    @Body() input: UpdateCategoryDto,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.categories.update(id, { ...input }, user.id, requestContext(req));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiOperation({ summary: 'Delete an unused category without children' })
  remove(
    @Param('id', ObjectIdPipe) id: string,
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
  ) {
    return this.categories.remove(id, user.id, requestContext(req));
  }
}

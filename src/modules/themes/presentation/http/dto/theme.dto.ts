import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsMongoId,
  IsNumber,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
  ValidateIf,
} from 'class-validator';
import { MediaResponseDto } from '../../../../media/presentation/http/dto/media.dto';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const slug = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
const parseBoolean = ({ value }: { value: unknown }) =>
  value === true || value === 'true' ? true : value === false || value === 'false' ? false : value;
const splitList = ({ value }: { value: unknown }) =>
  typeof value === 'string'
    ? value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : value;

export class ThemeSeoDto {
  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(320)
  description?: string;

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  keywords?: string[];

  @ApiPropertyOptional({ nullable: true })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsMongoId()
  ogImage?: string | null;
}

export class CreateThemeDto {
  @ApiProperty({ example: 'Minimal Store' })
  @Transform(trim)
  @IsString()
  @Length(1, 160)
  name!: string;

  @ApiProperty({ example: 'minimal-store' })
  @Transform(slug)
  @IsString()
  @Length(1, 160)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug!: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(300)
  shortDescription?: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  description?: string;

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsMongoId({ each: true })
  categoryIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsMongoId({ each: true })
  tagIds?: string[];

  @ApiPropertyOptional({ nullable: true })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsMongoId()
  thumbnail?: string | null;

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(30)
  @IsMongoId({ each: true })
  gallery?: string[];

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(2048)
  demoUrl?: string;

  @ApiPropertyOptional({ enum: ['internal', 'external'], default: 'internal' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(['internal', 'external'])
  demoType?: 'internal' | 'external';

  @ApiPropertyOptional({ minimum: 0, default: 0 })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ minimum: 0, nullable: true })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  salePrice?: number | null;

  @ApiPropertyOptional({ default: 'VND' })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 3)
  currency?: string;

  @ApiPropertyOptional({ type: [String], description: 'Reserved for future licensing support' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  licenseTypes?: string[];

  @ApiPropertyOptional({ nullable: true })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsMongoId()
  fileId?: string | null;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(40)
  currentVersion?: string;

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  techStack?: string[];

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(parseBoolean)
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({
    enum: ['draft', 'archived'],
    description: 'Use the publish endpoint to make a theme public',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(['draft', 'archived'])
  status?: 'draft' | 'archived';

  @ApiPropertyOptional({ type: ThemeSeoDto })
  @ValidateIf((_object, value) => value !== undefined)
  @ValidateNested()
  @Type(() => ThemeSeoDto)
  seo?: ThemeSeoDto;
}

export class UpdateThemeDto extends PartialType(CreateThemeDto, { skipNullProperties: false }) {}

export class ListThemesDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 12 })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    description: 'MongoDB text search over name, shortDescription and seo.title',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsMongoId()
  categoryId?: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsMongoId()
  tagId?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(parseBoolean)
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ description: 'Comma separated or repeated tech stack values' })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(splitList)
  @IsArray()
  @IsString({ each: true })
  techStack?: string[];

  @ApiPropertyOptional({
    enum: ['newest', 'oldest', 'price_asc', 'price_desc', 'popular', 'featured'],
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(['newest', 'oldest', 'price_asc', 'price_desc', 'popular', 'featured'])
  sort?: string;

  @ApiPropertyOptional({ enum: ['draft', 'published', 'archived'] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(['draft', 'published', 'archived'])
  status?: 'draft' | 'published' | 'archived';

  @ApiPropertyOptional({ description: 'Include soft-deleted records in the admin list' })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(parseBoolean)
  @IsBoolean()
  includeDeleted?: boolean;
}

export class ThemeStatsResponseDto {
  @ApiProperty({ default: 0 })
  views!: number;

  @ApiProperty({ default: 0 })
  orderRequestCount!: number;

  @ApiProperty({ default: 0 })
  ratingAvg!: number;

  @ApiProperty({ default: 0 })
  ratingCount!: number;
}

export class ThemeSeoResponseDto extends OmitType(ThemeSeoDto, ['ogImage'] as const) {
  @ApiProperty({ type: MediaResponseDto, nullable: true })
  ogImage!: MediaResponseDto | null;
}

export class ThemeResponseDto extends OmitType(CreateThemeDto, [
  'status',
  'thumbnail',
  'gallery',
  'seo',
] as const) {
  @ApiProperty()
  _id!: string;

  @ApiProperty({ type: MediaResponseDto, nullable: true })
  thumbnail!: MediaResponseDto | null;

  @ApiProperty({ type: [MediaResponseDto] })
  gallery!: MediaResponseDto[];

  @ApiProperty({ type: ThemeSeoResponseDto })
  seo!: ThemeSeoResponseDto;

  @ApiProperty({ enum: ['draft', 'published', 'archived'] })
  status!: string;

  @ApiProperty({ type: ThemeStatsResponseDto })
  stats!: ThemeStatsResponseDto;

  @ApiProperty({ type: String, nullable: true })
  createdBy!: string | null;

  @ApiProperty({ type: String, nullable: true })
  updatedBy!: string | null;

  @ApiProperty({ type: Date, nullable: true })
  publishedAt!: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  deletedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class PaginationResponseDto {
  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  total!: number;

  @ApiProperty()
  totalPages!: number;
}

export class ThemePageResponseDto {
  @ApiProperty({ type: [ThemeResponseDto] })
  items!: ThemeResponseDto[];

  @ApiProperty({ type: PaginationResponseDto })
  pagination!: PaginationResponseDto;
}

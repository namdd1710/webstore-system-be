import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsDefined,
  IsEnum,
  IsInt,
  IsMongoId,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ORDER_REQUEST_STATUSES, OrderRequestStatus } from '../../../domain/order-request';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class OrderRequestCustomerDto {
  @ApiProperty({ example: 'Nguyen Van A' })
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  name!: string;

  @ApiProperty({ example: 'customer@example.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: '+84901234567' })
  @Transform(trim)
  @IsString()
  @Length(1, 40)
  phone!: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(160)
  company?: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  address?: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(2000)
  note?: string;
}

export class CreateOrderRequestDto {
  @ApiProperty({ type: OrderRequestCustomerDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => OrderRequestCustomerDto)
  customer!: OrderRequestCustomerDto;

  @ApiPropertyOptional({
    nullable: true,
    description: 'A published theme ObjectId; details are snapshotted on submit',
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsMongoId()
  themeId?: string | null;

  @ApiPropertyOptional({
    example: 'minimal-store',
    description: 'A published theme slug; must match themeId when both are supplied',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @Length(1, 160)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  themeSlug?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  budget?: number | null;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  timeline?: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(4000)
  message?: string;

  @ApiPropertyOptional({ enum: ['theme_detail', 'contact_page'] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(['theme_detail', 'contact_page'])
  source?: 'theme_detail' | 'contact_page';

  @ApiPropertyOptional({
    description: 'Optional reCAPTCHA token. Local development accepts a missing token.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  recaptchaToken?: string;
}

export class ListOrderRequestsDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ enum: ORDER_REQUEST_STATUSES })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(ORDER_REQUEST_STATUSES)
  status?: OrderRequestStatus;

  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class UpdateOrderRequestDto {
  @ApiPropertyOptional({ enum: ORDER_REQUEST_STATUSES })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(ORDER_REQUEST_STATUSES)
  status?: OrderRequestStatus;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(4000)
  adminNote?: string;

  @ApiPropertyOptional({ nullable: true })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsMongoId()
  assignedToId?: string | null;
}

export class OrderRequestResponseDto {
  @ApiProperty()
  _id!: string;

  @ApiProperty()
  code!: string;

  @ApiProperty({ type: OrderRequestCustomerDto })
  customer!: OrderRequestCustomerDto;

  @ApiProperty({ type: String, nullable: true })
  themeId!: string | null;

  @ApiProperty()
  themeName!: string;

  @ApiProperty()
  themeSlug!: string;

  @ApiProperty({ type: Number, nullable: true })
  budget!: number | null;

  @ApiProperty()
  timeline!: string;

  @ApiProperty()
  message!: string;

  @ApiProperty({ enum: ORDER_REQUEST_STATUSES })
  status!: OrderRequestStatus;

  @ApiProperty()
  adminNote!: string;

  @ApiProperty({ type: String, nullable: true })
  assignedToId!: string | null;

  @ApiProperty({ type: Date, nullable: true })
  contactedAt!: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  quotedAt!: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  convertedAt!: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  rejectedAt!: Date | null;

  @ApiProperty()
  source!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class OrderRequestPageResponseDto {
  @ApiProperty({ type: [OrderRequestResponseDto] })
  items!: OrderRequestResponseDto[];

  @ApiProperty({
    type: 'object',
    properties: {
      page: { type: 'number' },
      limit: { type: 'number' },
      total: { type: 'number' },
      totalPages: { type: 'number' },
    },
  })
  pagination!: { page: number; limit: number; total: number; totalPages: number };
}

export class OrderRequestSubmissionResponseDto {
  @ApiProperty()
  _id!: string;

  @ApiProperty({ example: 'REQ-20261207-0042' })
  code!: string;

  @ApiProperty({ enum: ['new'] })
  status!: 'new';

  @ApiProperty()
  createdAt!: Date;
}

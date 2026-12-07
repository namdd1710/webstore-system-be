import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { CONTACT_REQUEST_STATUSES, ContactRequestStatus } from '../../../domain/contact-request';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateContactRequestDto {
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  name!: string;

  @ApiProperty({ example: 'customer@example.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(40)
  phone?: string;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  subject?: string;

  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 4000)
  message!: string;

  @ApiPropertyOptional({
    description: 'Optional reCAPTCHA token. Local development accepts a missing token.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  recaptchaToken?: string;
}

export class ListContactRequestsDto {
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

  @ApiPropertyOptional({ enum: CONTACT_REQUEST_STATUSES })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(CONTACT_REQUEST_STATUSES)
  status?: ContactRequestStatus;

  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class UpdateContactRequestDto {
  @ApiPropertyOptional({ enum: CONTACT_REQUEST_STATUSES })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(CONTACT_REQUEST_STATUSES)
  status?: ContactRequestStatus;

  @ApiPropertyOptional()
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(4000)
  adminNote?: string;
}

export class ContactRequestResponseDto {
  @ApiProperty()
  _id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  phone!: string;

  @ApiProperty()
  subject!: string;

  @ApiProperty()
  message!: string;

  @ApiProperty({ enum: CONTACT_REQUEST_STATUSES })
  status!: ContactRequestStatus;

  @ApiProperty()
  adminNote!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class ContactRequestPageResponseDto {
  @ApiProperty({ type: [ContactRequestResponseDto] })
  items!: ContactRequestResponseDto[];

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

export class ContactRequestSubmissionResponseDto {
  @ApiProperty()
  _id!: string;

  @ApiProperty({ enum: ['new'] })
  status!: 'new';

  @ApiProperty()
  createdAt!: Date;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsString, Length, Max, MaxLength, Min, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UploadMediaDto {
  @ApiProperty({ example: 'minimal-store.webp' })
  @Transform(trim)
  @IsString()
  @Length(1, 255)
  filename!: string;

  @ApiProperty({ example: 'Minimal Store.webp' })
  @Transform(trim)
  @IsString()
  @Length(1, 255)
  originalName!: string;

  @ApiProperty({ example: 'image/webp' })
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  mimeType!: string;

  @ApiProperty({
    example: 184320,
    minimum: 0,
    maximum: 104857600,
    description: 'Bytes; images are limited to 10 MB, files to 100 MB',
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(104857600)
  size!: number;

  @ApiProperty({ example: 'https://cdn.example.com/minimal-store.webp' })
  @Transform(trim)
  @IsString()
  @Length(1, 2048)
  url!: string;

  @ApiPropertyOptional({ example: 'themes/minimal-store.webp' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(1024)
  key?: string;

  @ApiPropertyOptional({ enum: ['r2', 's3'], default: 'r2' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(['r2', 's3'])
  provider?: 'r2' | 's3';

  @ApiProperty({ enum: ['image', 'file'] })
  @IsEnum(['image', 'file'])
  type!: 'image' | 'file';
}

export class UploadMediaFileDto {
  @ApiPropertyOptional({
    enum: ['image', 'file'],
    description: 'Defaults to image for image MIME types and file otherwise',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(['image', 'file'])
  type?: 'image' | 'file';
}

export class MediaResponseDto extends UploadMediaDto {
  @ApiProperty()
  _id!: string;

  @ApiProperty({ type: String, nullable: true })
  uploadedBy!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

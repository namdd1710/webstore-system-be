import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayMaxSize,
  IsArray,
  IsDefined,
  IsString,
  Length,
  Matches,
  ValidateNested,
} from 'class-validator';

export class SettingWriteDto {
  @ApiProperty({ example: 'siteName' })
  @IsString()
  @Length(1, 120)
  @Matches(/^[a-zA-Z][a-zA-Z0-9_.-]*$/)
  key!: string;

  @ApiProperty({ description: 'JSON value stored in MongoDB' })
  @IsDefined()
  value!: unknown;

  @ApiProperty({ example: 'public' })
  @IsString()
  @Length(1, 80)
  @Matches(/^[a-zA-Z][a-zA-Z0-9_.-]*$/)
  group!: string;
}

export class UpdateSettingsDto {
  @ApiProperty({ type: [SettingWriteDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SettingWriteDto)
  settings!: SettingWriteDto[];
}

export class SettingResponseDto {
  @ApiProperty()
  _id!: string;

  @ApiProperty()
  key!: string;

  @ApiProperty()
  value!: unknown;

  @ApiProperty()
  group!: string;

  @ApiProperty({ type: String, nullable: true })
  updatedBy!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class PublicSettingsResponseDto {
  @ApiPropertyOptional()
  siteName?: string;

  @ApiPropertyOptional()
  hotline?: string;

  @ApiPropertyOptional()
  email?: string;
}

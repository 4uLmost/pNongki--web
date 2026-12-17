import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PromotionStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  HTTP_URL_OPTIONS,
  emptyStringToNull,
  trimString,
} from './create-place.dto.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class CreateAdminPromotionDto {
  @ApiProperty({ description: 'UUID tempat terkait banner promosi' })
  @Matches(UUID_REGEX, { message: 'placeId harus berupa UUID yang valid.' })
  placeId!: string;

  @ApiProperty({ example: 'Promo Grand Opening Koffie Dago', minLength: 3, maxLength: 120 })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Judul banner harus berupa teks.' })
  @MinLength(3, { message: 'Judul banner minimal 3 karakter.' })
  @MaxLength(120, { message: 'Judul banner maksimal 120 karakter.' })
  title!: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 200 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Subjudul banner harus berupa teks.' })
  @MaxLength(200, { message: 'Subjudul banner maksimal 200 karakter.' })
  subtitle?: string | null;

  @ApiProperty({ example: 'https://cdn.pnongki.id/promotions/hero-1.webp' })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'URL banner harus berupa teks.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Gambar banner harus berupa URL HTTP/HTTPS valid dari R2 (bukan Base64).',
  })
  @MaxLength(1000, { message: 'URL gambar banner maksimal 1000 karakter.' })
  bannerUrl!: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Tautan tujuan harus berupa teks URL.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Tautan tujuan promosi harus berupa URL HTTP/HTTPS valid.',
  })
  @MaxLength(500, { message: 'Tautan tujuan maksimal 500 karakter.' })
  targetUrl?: string | null;

  @ApiProperty({ example: '2026-12-16' })
  @Transform(({ value }) => trimString(value))
  @IsDateString({}, { message: 'Tanggal mulai tidak valid.' })
  startDate!: string;

  @ApiProperty({ example: '2026-12-31' })
  @Transform(({ value }) => trimString(value))
  @IsDateString({}, { message: 'Tanggal berakhir tidak valid.' })
  endDate!: string;

  @ApiPropertyOptional({ enum: PromotionStatus, default: PromotionStatus.APPROVED })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(PromotionStatus, {
    message: 'status harus berupa PENDING, APPROVED, REJECTED, atau EXPIRED.',
  })
  status?: PromotionStatus;
}

export class UpdateAdminPromotionDto {
  @ApiPropertyOptional({ enum: PromotionStatus })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(PromotionStatus, {
    message: 'status harus berupa PENDING, APPROVED, REJECTED, atau EXPIRED.',
  })
  status?: PromotionStatus;

  @ApiPropertyOptional({ nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'adminNotes harus berupa teks.' })
  @MaxLength(500, { message: 'adminNotes maksimal 500 karakter.' })
  adminNotes?: string | null;

  @ApiPropertyOptional({ minLength: 3, maxLength: 120 })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Judul banner harus berupa teks.' })
  @MinLength(3, { message: 'Judul banner minimal 3 karakter.' })
  @MaxLength(120, { message: 'Judul banner maksimal 120 karakter.' })
  title?: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 200 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Subjudul banner harus berupa teks.' })
  @MaxLength(200, { message: 'Subjudul banner maksimal 200 karakter.' })
  subtitle?: string | null;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'URL banner harus berupa teks.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Gambar banner harus berupa URL HTTP/HTTPS valid dari R2 (bukan Base64).',
  })
  @MaxLength(1000, { message: 'URL gambar banner maksimal 1000 karakter.' })
  bannerUrl?: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Tautan tujuan harus berupa teks URL.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Tautan tujuan promosi harus berupa URL HTTP/HTTPS valid.',
  })
  @MaxLength(500, { message: 'Tautan tujuan maksimal 500 karakter.' })
  targetUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsDateString({}, { message: 'Tanggal mulai tidak valid.' })
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsDateString({}, { message: 'Tanggal berakhir tidak valid.' })
  endDate?: string;
}

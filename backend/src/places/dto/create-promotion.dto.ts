import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  HTTP_URL_OPTIONS,
  emptyStringToNull,
  trimString,
} from './create-place.dto.js';

export class CreatePromotionDto {
  @ApiProperty({
    example: 'Diskon 20% Nugas Pagi Mahasiswa',
    minLength: 3,
    maxLength: 120,
  })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Judul promosi harus berupa teks.' })
  @MinLength(3, { message: 'Judul promosi minimal 3 karakter.' })
  @MaxLength(120, { message: 'Judul promosi maksimal 120 karakter.' })
  title!: string;

  @ApiPropertyOptional({
    example: 'Tunjukkan KTM sebelum pukul 11.00 WIB di kasir.',
    maxLength: 200,
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Subjudul promosi harus berupa teks.' })
  @MaxLength(200, { message: 'Subjudul promosi maksimal 200 karakter.' })
  subtitle?: string | null;

  @ApiProperty({
    example: 'https://cdn.pnongki.id/promotions/promo-pagi.webp',
    maxLength: 1000,
  })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'URL gambar banner harus berupa string.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Gambar banner promosi harus berupa URL HTTP/HTTPS valid dari R2 (bukan Base64).',
  })
  @MaxLength(1000, { message: 'URL gambar banner maksimal 1000 karakter.' })
  bannerUrl!: string;

  @ApiPropertyOptional({
    example: 'https://instagram.com/koffiedago',
    maxLength: 500,
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Tautan tujuan harus berupa teks URL.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Tautan tujuan promosi harus berupa URL HTTP/HTTPS valid.',
  })
  @MaxLength(500, { message: 'Tautan tujuan maksimal 500 karakter.' })
  targetUrl?: string | null;

  @ApiProperty({
    example: '2026-12-20',
    description: 'Tanggal mulai penayangan banner (ISO-8601 date string)',
  })
  @Transform(({ value }) => trimString(value))
  @IsDateString({}, { message: 'Tanggal mulai promosi harus berupa tanggal valid (YYYY-MM-DD).' })
  startDate!: string;

  @ApiProperty({
    example: '2026-12-31',
    description: 'Tanggal berakhir penayangan banner (ISO-8601 date string)',
  })
  @Transform(({ value }) => trimString(value))
  @IsDateString({}, { message: 'Tanggal berakhir promosi harus berupa tanggal valid (YYYY-MM-DD).' })
  endDate!: string;
}

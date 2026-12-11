import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type, type TransformFnParams } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ALLOWED_CATEGORY_FILTERS,
  ALLOWED_SORT_OPTIONS,
  type AllowedSortOption,
} from '../places.utils.js';

function parseOptionalBoolean({ obj, key }: TransformFnParams): unknown {
  const raw = obj && key ? (obj as Record<string, unknown>)[key] : undefined;
  if (raw === undefined || raw === null || raw === '') {
    return undefined;
  }
  if (typeof raw === 'boolean') {
    return raw;
  }
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return raw;
}

function parseOptionalStringArray({ obj, key }: TransformFnParams): unknown {
  const raw = obj && key ? (obj as Record<string, unknown>)[key] : undefined;
  if (raw === undefined || raw === null || raw === '') {
    return undefined;
  }
  const items = Array.isArray(raw) ? raw : [raw];
  const parsed = items
    .flatMap((entry) => (typeof entry === 'string' ? entry.split(',') : [entry]))
    .map((entry) => (typeof entry === 'string' ? entry.trim() : entry))
    .filter((entry) => entry !== '');

  return parsed.length > 0 ? parsed : undefined;
}

export class QueryPlacesDto {
  @ApiPropertyOptional({
    minimum: 1,
    default: 1,
    description: 'Nomor halaman katalog',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Parameter page harus berupa bilangan bulat.' })
  @Min(1, { message: 'Parameter page minimal 1.' })
  page?: number;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 100,
    default: 12,
    description: 'Jumlah tempat per halaman',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Parameter limit harus berupa bilangan bulat.' })
  @Min(1, { message: 'Parameter limit minimal 1.' })
  @Max(100, { message: 'Parameter limit maksimal 100.' })
  limit?: number;

  @ApiPropertyOptional({
    maxLength: 100,
    description: 'Kata kunci nama tempat, kota, alamat, menu, atau fasilitas',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Kata kunci pencarian maksimal 100 karakter.' })
  query?: string;

  @ApiPropertyOptional({
    enum: ALLOWED_CATEGORY_FILTERS,
    description: 'Filter kategori atau kategori khusus katalog',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn(ALLOWED_CATEGORY_FILTERS, {
    message: 'Kategori filter tempat tidak valid.',
  })
  category?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Daftar fasilitas wajib (pisahkan dengan koma atau multi-query)',
  })
  @IsOptional()
  @Transform(parseOptionalStringArray)
  @IsArray({ message: 'Parameter facilities harus berupa daftar teks.' })
  @IsString({ each: true })
  @ArrayMaxSize(15, { message: 'Maksimal 15 filter fasilitas sekaligus.' })
  facilities?: string[];

  @ApiPropertyOptional({
    minimum: 0,
    maximum: 5,
    description: 'Batas minimal rating tempat (0 - 5)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Parameter minRating harus berupa angka.' })
  @Min(0, { message: 'Parameter minRating minimal 0.' })
  @Max(5, { message: 'Parameter minRating maksimal 5.' })
  minRating?: number;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Filter tempat yang sedang buka pada waktu WIB saat ini',
  })
  @IsOptional()
  @Transform(parseOptionalBoolean)
  @IsBoolean({ message: 'Parameter openNow harus bernilai boolean.' })
  openNow?: boolean;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Filter khusus tempat yang buka 24 jam',
  })
  @IsOptional()
  @Transform(parseOptionalBoolean)
  @IsBoolean({ message: 'Parameter open24Hours harus bernilai boolean.' })
  open24Hours?: boolean;

  @ApiPropertyOptional({
    minimum: -90,
    maximum: 90,
    description: 'Garis lintang pengguna untuk perhitungan jarak Haversine',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Parameter lat harus berupa angka koordinat.' })
  @Min(-90, { message: 'Parameter lat minimal -90.' })
  @Max(90, { message: 'Parameter lat maksimal 90.' })
  lat?: number;

  @ApiPropertyOptional({
    minimum: -180,
    maximum: 180,
    description: 'Garis bujur pengguna untuk perhitungan jarak Haversine',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Parameter lng harus berupa angka koordinat.' })
  @Min(-180, { message: 'Parameter lng minimal -180.' })
  @Max(180, { message: 'Parameter lng maksimal 180.' })
  lng?: number;

  @ApiPropertyOptional({
    minimum: 0.1,
    maximum: 1000,
    description: 'Batas maksimal radius jarak Haversine dalam kilometer',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Parameter radiusKm harus berupa angka.' })
  @Min(0.1, { message: 'Parameter radiusKm minimal 0.1 km.' })
  @Max(1000, { message: 'Parameter radiusKm maksimal 1000 km.' })
  radiusKm?: number;

  @ApiPropertyOptional({
    maxLength: 80,
    description: 'Filter nama kota atau area tempat',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80, { message: 'Parameter city maksimal 80 karakter.' })
  city?: string;

  @ApiPropertyOptional({
    enum: ALLOWED_SORT_OPTIONS,
    default: 'distance',
    description: 'Urutan hasil katalog',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn(ALLOWED_SORT_OPTIONS, {
    message: 'Parameter sort tidak valid.',
  })
  sort?: AllowedSortOption;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export const HTTP_URL_OPTIONS = {
  protocols: ['http', 'https'],
  require_protocol: true,
  require_tld: false,
};

export const ALLOWED_CREATE_CATEGORIES = [
  'NONGKRONG',
  'NUGAS',
  'OLAHRAGA',
  'FASILITAS_PUBLIK',
] as const;

export function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

export function emptyStringToNull(value: unknown): unknown {
  if (value === null) return null;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export function parseCoordinate(value: unknown): number {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    typeof value === 'boolean' ||
    typeof value === 'object'
  ) {
    return Number.NaN;
  }
  return Number(value);
}

export function transformBooleanInput(value: unknown): unknown {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return value;
}

export function normalizeCategoryInput(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.trim().toUpperCase().replace(/-/g, '_');
  return clean === 'FASILITAS_UMUM' ? 'FASILITAS_PUBLIK' : clean;
}

export function normalizeCategoriesInput(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  const normalized = value.map((entry) => normalizeCategoryInput(entry));
  const unique: unknown[] = [];
  for (const item of normalized) {
    if (!unique.includes(item)) {
      unique.push(item);
    }
  }
  return unique;
}

export class CreatePlaceMenuItemDto {
  @ApiPropertyOptional({ example: 'menu-1' })
  @IsOptional()
  @Transform(({ value }) =>
    value === undefined || value === null ? undefined : String(value),
  )
  @IsString({ message: 'ID menu harus berupa string.' })
  @MaxLength(64, { message: 'ID menu maksimal 64 karakter.' })
  id?: string;

  @ApiProperty({ example: 'Es Kopi Susu Creamy', minLength: 1, maxLength: 100 })
  @IsString({ message: 'Nama menu harus berupa string.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(1, { message: 'Nama menu wajib diisi.' })
  @MaxLength(100, { message: 'Nama menu maksimal 100 karakter.' })
  name!: string;

  @ApiProperty({ example: 'Rp 22.000', maxLength: 60 })
  @IsString({ message: 'Harga menu harus berupa string.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(60, { message: 'Harga menu maksimal 60 karakter.' })
  price!: string;

  @ApiPropertyOptional({ example: 'kopi', maxLength: 40 })
  @IsOptional()
  @IsString({ message: 'Kategori menu harus berupa string.' })
  @MaxLength(40, { message: 'Kategori menu maksimal 40 karakter.' })
  category?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.pnongki.id/menus/sample.webp',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf(
    (_, value) =>
      value !== undefined &&
      value !== null &&
      (typeof value !== 'string' || value.trim() !== ''),
  )
  @IsString({ message: 'Foto menu harus berupa URL string.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Foto menu harus berupa URL HTTP/HTTPS valid (bukan Base64).',
  })
  image?: string;

  @ApiPropertyOptional({ example: 'Menu andalan', maxLength: 300 })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Deskripsi menu harus berupa string.' })
  @MaxLength(300, { message: 'Deskripsi menu maksimal 300 karakter.' })
  desc?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(({ value }) => transformBooleanInput(value))
  @IsBoolean({ message: 'isRecommended harus berupa boolean.' })
  isRecommended?: boolean;

  @ApiPropertyOptional({ example: 'Rekomendasi', maxLength: 40, nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString({ message: 'Tag menu harus berupa string.' })
  @MaxLength(40, { message: 'Tag menu maksimal 40 karakter.' })
  tag?: string | null;

  @ApiPropertyOptional({
    enum: ['primary', 'success', 'neutral'],
    example: 'primary',
  })
  @IsOptional()
  @IsIn(['primary', 'success', 'neutral'], {
    message: 'tagType harus bernilai primary, success, atau neutral.',
  })
  tagType?: 'primary' | 'success' | 'neutral';
}

export class CreatePlaceDto {
  @ApiProperty({ example: 'Koffie Senja Dago', minLength: 3, maxLength: 100 })
  @IsString({ message: 'Nama tempat harus berupa string.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(3, { message: 'Nama tempat minimal 3 karakter.' })
  @MaxLength(100, { message: 'Nama tempat maksimal 100 karakter.' })
  name!: string;

  @ApiPropertyOptional({
    enum: ALLOWED_CREATE_CATEGORIES,
    example: 'NUGAS',
  })
  @IsOptional()
  @Transform(({ value }) => normalizeCategoryInput(value))
  @IsIn(ALLOWED_CREATE_CATEGORIES, {
    message: 'Kategori harus NONGKRONG, NUGAS, OLAHRAGA, atau FASILITAS_PUBLIK.',
  })
  category?: (typeof ALLOWED_CREATE_CATEGORIES)[number];

  @ApiPropertyOptional({
    enum: ALLOWED_CREATE_CATEGORIES,
    isArray: true,
    example: ['NUGAS', 'NONGKRONG'],
  })
  @IsOptional()
  @Transform(({ value }) => normalizeCategoriesInput(value))
  @IsArray({ message: 'categories harus berupa array.' })
  @ArrayMinSize(1, { message: 'Pilih minimal 1 kategori utama.' })
  @ArrayMaxSize(4, { message: 'Maksimal 4 kategori utama.' })
  @IsIn(ALLOWED_CREATE_CATEGORIES, {
    each: true,
    message: 'Setiap kategori harus NONGKRONG, NUGAS, OLAHRAGA, atau FASILITAS_PUBLIK.',
  })
  categories?: (typeof ALLOWED_CREATE_CATEGORIES)[number][];

  @ApiProperty({
    example: 'Jl. Ir. H. Juanda No. 112, Coblong, Kota Bandung',
    minLength: 5,
    maxLength: 300,
  })
  @IsString({ message: 'Alamat tempat harus berupa string.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(5, { message: 'Alamat lengkap minimal 5 karakter.' })
  @MaxLength(300, { message: 'Alamat lengkap maksimal 300 karakter.' })
  address!: string;

  @ApiProperty({ example: 'Coblong, Kota Bandung', minLength: 2, maxLength: 120 })
  @IsString({ message: 'Kota/wilayah harus berupa string.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(2, { message: 'Kota/wilayah minimal 2 karakter.' })
  @MaxLength(120, { message: 'Kota/wilayah maksimal 120 karakter.' })
  city!: string;

  @ApiProperty({ example: -6.89182, minimum: -90, maximum: 90 })
  @Transform(({ value }) => parseCoordinate(value))
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Latitude harus berupa angka valid.' },
  )
  @Min(-90, { message: 'Latitude minimal -90.' })
  @Max(90, { message: 'Latitude maksimal 90.' })
  latitude!: number;

  @ApiProperty({ example: 107.61194, minimum: -180, maximum: 180 })
  @Transform(({ value }) => parseCoordinate(value))
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Longitude harus berupa angka valid.' },
  )
  @Min(-180, { message: 'Longitude minimal -180.' })
  @Max(180, { message: 'Longitude maksimal 180.' })
  longitude!: number;

  @ApiPropertyOptional({ example: 'https://cdn.pnongki.id/places/cover.webp' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Foto sampul harus berupa URL HTTP/HTTPS valid (bukan Base64).',
  })
  coverImageUrl?: string;

  @ApiPropertyOptional({ example: 'Rp 20.000 - Rp 45.000', maxLength: 80 })
  @IsOptional()
  @IsString({ message: 'Rentang harga harus berupa string.' })
  @MaxLength(80, { message: 'Rentang harga maksimal 80 karakter.' })
  priceRange?: string;

  @ApiPropertyOptional({ example: 'Buka 08:00 - 22:00', maxLength: 80 })
  @IsOptional()
  @IsString({ message: 'Status jam buka harus berupa string.' })
  @MaxLength(80, { message: 'Status jam buka maksimal 80 karakter.' })
  openStatus?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString({ message: 'Deskripsi harus berupa string.' })
  @MaxLength(1000, { message: 'Deskripsi maksimal 1000 karakter.' })
  description?: string;

  @ApiPropertyOptional({ type: [String], example: ['Wi-Fi Kencang (> 50 Mbps)'] })
  @IsOptional()
  @IsArray({ message: 'facilities harus berupa array string.' })
  @ArrayMaxSize(30, { message: 'Maksimal 30 fasilitas.' })
  @IsString({ each: true, message: 'Setiap fasilitas harus berupa string.' })
  @MaxLength(80, { each: true, message: 'Nama fasilitas maksimal 80 karakter.' })
  facilities?: string[];

  @ApiPropertyOptional({
    example: { is24Hours: false, mode: 'everyday', weekday: '08:00 - 22:00', weekend: null },
  })
  @IsOptional()
  @IsObject({ message: 'openingHours harus berupa objek.' })
  openingHours?: Record<string, unknown>;

  @ApiPropertyOptional({ example: 'Es Kopi Susu Creamy', maxLength: 160 })
  @IsOptional()
  @IsString({ message: 'recommendedMenu harus berupa string.' })
  @MaxLength(160, { message: 'recommendedMenu maksimal 160 karakter.' })
  recommendedMenu?: string;

  @ApiPropertyOptional({ type: [CreatePlaceMenuItemDto] })
  @IsOptional()
  @IsArray({ message: 'menus harus berupa array.' })
  @ArrayMaxSize(30, { message: 'Maksimal 30 item menu rekomendasi.' })
  @ValidateNested({ each: true })
  @Type(() => CreatePlaceMenuItemDto)
  menus?: CreatePlaceMenuItemDto[];

  @ApiPropertyOptional({
    type: [String],
    example: ['https://cdn.pnongki.id/menus/book-1.webp'],
  })
  @IsOptional()
  @IsArray({ message: 'menuImages harus berupa daftar URL gambar.' })
  @ArrayMaxSize(12, { message: 'Maksimal 12 foto buku menu.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    each: true,
    message: 'Setiap URL foto buku menu harus valid (bukan Base64).',
  })
  menuImages?: string[];

  @ApiPropertyOptional({
    type: [String],
    example: ['https://cdn.pnongki.id/places/indoor-1.webp'],
  })
  @IsOptional()
  @IsArray({ message: 'venuePhotos harus berupa daftar URL gambar.' })
  @ArrayMaxSize(15, { message: 'Maksimal 15 foto area tempat.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    each: true,
    message: 'Setiap URL foto area harus valid (bukan Base64).',
  })
  venuePhotos?: string[];

  @ApiPropertyOptional({ example: 'https://wa.me/628123456789' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Tautan reservasi harus berupa URL HTTP/HTTPS valid.',
  })
  bookingUrl?: string;

  @ApiPropertyOptional({ example: '0812-3456-7890', maxLength: 40 })
  @IsOptional()
  @IsString({ message: 'Nomor kontak harus berupa string.' })
  @MaxLength(40, { message: 'Nomor kontak maksimal 40 karakter.' })
  contactPhone?: string;

  @ApiPropertyOptional({ example: '@koffiesenja.bdg', maxLength: 80 })
  @IsOptional()
  @IsString({ message: 'Akun Instagram harus berupa string.' })
  @MaxLength(80, { message: 'Akun Instagram maksimal 80 karakter.' })
  instagram?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    return value;
  })
  @IsBoolean({ message: 'requestPartnership harus berupa boolean.' })
  requestPartnership?: boolean;

  @ApiPropertyOptional({ example: 'Dewi Pratama', maxLength: 100 })
  @IsOptional()
  @IsString({ message: 'Nama PIC harus berupa string.' })
  @MaxLength(100, { message: 'Nama PIC maksimal 100 karakter.' })
  picName?: string;

  @ApiPropertyOptional({ example: 'Owner / Pemilik Usaha', maxLength: 100 })
  @IsOptional()
  @IsString({ message: 'Jabatan PIC harus berupa string.' })
  @MaxLength(100, { message: 'Jabatan PIC maksimal 100 karakter.' })
  picRole?: string;

  @ApiPropertyOptional({ example: 'official@koffiesenja.id' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsEmail({}, { message: 'Format email PIC tidak valid.' })
  picEmail?: string;

  @ApiPropertyOptional({ example: '1234567890123', maxLength: 120 })
  @IsOptional()
  @IsString({ message: 'Nomor dokumen legal harus berupa string.' })
  @MaxLength(120, { message: 'Nomor dokumen legal maksimal 120 karakter.' })
  legalDoc?: string;

  @ApiPropertyOptional({ example: 'https://drive.google.com/drive/folders/abc' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Tautan berkas pendukung harus berupa URL HTTP/HTTPS valid.',
  })
  proofUrl?: string;

  @ApiPropertyOptional({
    example: 'table_reservation, verified_badge',
    maxLength: 250,
  })
  @IsOptional()
  @IsString({ message: 'Layanan kemitraan harus berupa string.' })
  @MaxLength(250, { message: 'Layanan kemitraan maksimal 250 karakter.' })
  partnershipServices?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString({ message: 'Catatan kemitraan harus berupa string.' })
  @MaxLength(500, { message: 'Catatan kemitraan maksimal 500 karakter.' })
  partnershipNotes?: string;
}

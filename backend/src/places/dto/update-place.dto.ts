import { ApiPropertyOptional } from '@nestjs/swagger';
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
import {
  ALLOWED_CREATE_CATEGORIES,
  CreatePlaceMenuItemDto,
  HTTP_URL_OPTIONS,
  emptyStringToNull,
  emptyStringToUndefined,
  normalizeCategoriesInput,
  normalizeCategoryInput,
  parseCoordinate,
  trimString,
} from './create-place.dto.js';

export class UpdatePlaceDto {
  @ApiPropertyOptional({ example: 'Koffie Senja Dago', minLength: 3, maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama tempat harus berupa string.' })
  @MinLength(3, { message: 'Nama tempat minimal 3 karakter.' })
  @MaxLength(100, { message: 'Nama tempat maksimal 100 karakter.' })
  name?: string;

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

  @ApiPropertyOptional({
    example: 'Jl. Ir. H. Juanda No. 112, Coblong, Kota Bandung',
    minLength: 5,
    maxLength: 300,
  })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Alamat tempat harus berupa string.' })
  @MinLength(5, { message: 'Alamat lengkap minimal 5 karakter.' })
  @MaxLength(300, { message: 'Alamat lengkap maksimal 300 karakter.' })
  address?: string;

  @ApiPropertyOptional({ example: 'Coblong, Kota Bandung', minLength: 2, maxLength: 120 })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Kota/wilayah harus berupa string.' })
  @MinLength(2, { message: 'Kota/wilayah minimal 2 karakter.' })
  @MaxLength(120, { message: 'Kota/wilayah maksimal 120 karakter.' })
  city?: string;

  @ApiPropertyOptional({ example: -6.89182, minimum: -90, maximum: 90 })
  @IsOptional()
  @Transform(({ value }) => parseCoordinate(value))
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Latitude harus berupa angka valid.' },
  )
  @Min(-90, { message: 'Latitude minimal -90.' })
  @Max(90, { message: 'Latitude maksimal 90.' })
  latitude?: number;

  @ApiPropertyOptional({ example: 107.61194, minimum: -180, maximum: 180 })
  @IsOptional()
  @Transform(({ value }) => parseCoordinate(value))
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Longitude harus berupa angka valid.' },
  )
  @Min(-180, { message: 'Longitude minimal -180.' })
  @Max(180, { message: 'Longitude maksimal 180.' })
  longitude?: number;

  @ApiPropertyOptional({
    example: 'https://cdn.pnongki.id/places/cover.webp',
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Foto sampul harus berupa URL string.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Foto sampul harus berupa URL HTTP/HTTPS valid (bukan Base64).',
  })
  coverImageUrl?: string | null;

  @ApiPropertyOptional({ example: 'Rp 20.000 - Rp 45.000', maxLength: 80, nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Rentang harga harus berupa string.' })
  @MaxLength(80, { message: 'Rentang harga maksimal 80 karakter.' })
  priceRange?: string | null;

  @ApiPropertyOptional({ example: 'Buka 08:00 - 22:00', maxLength: 80, nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Status jam buka harus berupa string.' })
  @MaxLength(80, { message: 'Status jam buka maksimal 80 karakter.' })
  openStatus?: string | null;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Deskripsi harus berupa string.' })
  @MaxLength(1000, { message: 'Deskripsi maksimal 1000 karakter.' })
  description?: string;

  @ApiPropertyOptional({
    example: { is24Hours: false, mode: 'everyday', weekday: '08:00 - 22:00', weekend: '08:00 - 22:00' },
  })
  @IsOptional()
  @IsObject({ message: 'openingHours harus berupa objek.' })
  openingHours?: Record<string, unknown>;

  @ApiPropertyOptional({ type: [String], example: ['WiFi', 'Stopkontak di Banyak Meja'] })
  @IsOptional()
  @IsArray({ message: 'facilities harus berupa array string.' })
  @ArrayMaxSize(30, { message: 'Maksimal 30 fasilitas.' })
  @IsString({ each: true, message: 'Setiap fasilitas harus berupa string.' })
  @MaxLength(80, { each: true, message: 'Nama fasilitas maksimal 80 karakter.' })
  facilities?: string[];

  @ApiPropertyOptional({ example: 'Es Kopi Susu Creamy', maxLength: 160, nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'recommendedMenu harus berupa string.' })
  @MaxLength(160, { message: 'recommendedMenu maksimal 160 karakter.' })
  recommendedMenu?: string | null;

  @ApiPropertyOptional({ type: [CreatePlaceMenuItemDto] })
  @IsOptional()
  @IsArray({ message: 'menus harus berupa array.' })
  @ArrayMaxSize(50, { message: 'Maksimal 50 item menu.' })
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

  @ApiPropertyOptional({ example: 'https://wa.me/628123456789', nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Tautan reservasi harus berupa URL string.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'Tautan reservasi harus berupa URL HTTP/HTTPS valid.',
  })
  bookingUrl?: string | null;

  @ApiPropertyOptional({ example: '0812-3456-7890', maxLength: 40, nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Nomor kontak harus berupa string.' })
  @MaxLength(40, { message: 'Nomor kontak maksimal 40 karakter.' })
  contactPhone?: string | null;

  @ApiPropertyOptional({ example: '@koffiesenja.bdg', maxLength: 80, nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Akun Instagram harus berupa string.' })
  @MaxLength(80, { message: 'Akun Instagram maksimal 80 karakter.' })
  instagram?: string | null;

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

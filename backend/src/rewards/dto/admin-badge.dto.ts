import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  emptyStringToNull,
  trimString,
} from '../../places/dto/create-place.dto.js';

const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function sanitizePerks(value: unknown): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) return value as string[];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : String(item ?? '').trim()))
    .filter(Boolean);
}

export class CreateBadgeDto {
  @ApiProperty({ example: 'Penjelajah Senja' })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama badge harus berupa teks.' })
  @MinLength(2, { message: 'Nama badge minimal 2 karakter.' })
  @MaxLength(80, { message: 'Nama badge maksimal 80 karakter.' })
  name!: string;

  @ApiProperty({ example: 'Emerald Explorer Card' })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama tier harus berupa teks.' })
  @MinLength(2, { message: 'Nama tier minimal 2 karakter.' })
  @MaxLength(100, { message: 'Nama tier maksimal 100 karakter.' })
  tierName!: string;

  @ApiProperty({ example: 250, minimum: 0 })
  @Type(() => Number)
  @IsInt({ message: 'Minimal XP harus berupa bilangan bulat.' })
  @Min(0, { message: 'Minimal XP tidak boleh negatif.' })
  @Max(9999999, { message: 'Minimal XP terlalu besar.' })
  minXp!: number;

  @ApiProperty({ example: 499, minimum: 0 })
  @Type(() => Number)
  @IsInt({ message: 'Maksimal XP harus berupa bilangan bulat.' })
  @Min(0, { message: 'Maksimal XP tidak boleh negatif.' })
  @Max(9999999, { message: 'Maksimal XP terlalu besar.' })
  maxXp!: number;

  @ApiProperty({ example: 'workspace_premium' })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama ikon Material Symbols harus berupa teks.' })
  @MinLength(2, { message: 'Ikon minimal 2 karakter.' })
  @MaxLength(60, { message: 'Ikon maksimal 60 karakter.' })
  icon!: string;

  @ApiProperty({ example: '#10B981' })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Warna badge harus berupa teks hex.' })
  @Matches(HEX_COLOR_REGEX, {
    message: 'Warna badge harus berupa kode hex valid (contoh: #10B981).',
  })
  badgeColor!: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 400 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Deskripsi badge harus berupa teks.' })
  @MaxLength(400, { message: 'Deskripsi badge maksimal 400 karakter.' })
  description?: string | null;

  @ApiPropertyOptional({ type: [String], default: [] })
  @IsOptional()
  @Transform(({ value }) => sanitizePerks(value))
  @IsArray({ message: 'Daftar perks harus berupa array teks.' })
  @IsString({ each: true, message: 'Setiap perk harus berupa teks.' })
  @MaxLength(200, { each: true, message: 'Setiap perk maksimal 200 karakter.' })
  perks?: string[];
}

export class UpdateBadgeDto {
  @ApiPropertyOptional({ example: 'Penjelajah Senja' })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama badge harus berupa teks.' })
  @MinLength(2, { message: 'Nama badge minimal 2 karakter.' })
  @MaxLength(80, { message: 'Nama badge maksimal 80 karakter.' })
  name?: string;

  @ApiPropertyOptional({ example: 'Emerald Explorer Card' })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama tier harus berupa teks.' })
  @MinLength(2, { message: 'Nama tier minimal 2 karakter.' })
  @MaxLength(100, { message: 'Nama tier maksimal 100 karakter.' })
  tierName?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Minimal XP harus berupa bilangan bulat.' })
  @Min(0, { message: 'Minimal XP tidak boleh negatif.' })
  @Max(9999999, { message: 'Minimal XP terlalu besar.' })
  minXp?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Maksimal XP harus berupa bilangan bulat.' })
  @Min(0, { message: 'Maksimal XP tidak boleh negatif.' })
  @Max(9999999, { message: 'Maksimal XP terlalu besar.' })
  maxXp?: number;

  @ApiPropertyOptional({ example: 'workspace_premium' })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama ikon Material Symbols harus berupa teks.' })
  @MinLength(2, { message: 'Ikon minimal 2 karakter.' })
  @MaxLength(60, { message: 'Ikon maksimal 60 karakter.' })
  icon?: string;

  @ApiPropertyOptional({ example: '#10B981' })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Warna badge harus berupa teks hex.' })
  @Matches(HEX_COLOR_REGEX, {
    message: 'Warna badge harus berupa kode hex valid (contoh: #10B981).',
  })
  badgeColor?: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 400 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Deskripsi badge harus berupa teks.' })
  @MaxLength(400, { message: 'Deskripsi badge maksimal 400 karakter.' })
  description?: string | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(({ value }) => sanitizePerks(value))
  @IsArray({ message: 'Daftar perks harus berupa array teks.' })
  @IsString({ each: true, message: 'Setiap perk harus berupa teks.' })
  @MaxLength(200, { each: true, message: 'Setiap perk maksimal 200 karakter.' })
  perks?: string[];
}

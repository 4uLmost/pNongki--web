import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RewardType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  HTTP_URL_OPTIONS,
  emptyStringToNull,
  trimString,
} from '../../places/dto/create-place.dto.js';

export class CreateRewardDto {
  @ApiProperty({ example: 'Tumbler Stainless pNongki! (500ml)' })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Judul reward harus berupa teks.' })
  @MinLength(3, { message: 'Judul reward minimal 3 karakter.' })
  @MaxLength(140, { message: 'Judul reward maksimal 140 karakter.' })
  title!: string;

  @ApiProperty({ enum: RewardType, example: 'MERCHANDISE' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(RewardType, {
    message: 'rewardType harus berupa VOUCHER atau MERCHANDISE.',
  })
  rewardType!: RewardType;

  @ApiProperty({ example: 300, minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: 'Biaya poin harus berupa bilangan bulat.' })
  @Min(1, { message: 'Biaya poin minimal 1.' })
  @Max(1000000, { message: 'Biaya poin terlalu besar.' })
  pointCost!: number;

  @ApiProperty({ example: 15, minimum: 0 })
  @Type(() => Number)
  @IsInt({ message: 'Stok harus berupa bilangan bulat.' })
  @Min(0, { message: 'Stok tidak boleh kurang dari 0.' })
  @Max(1000000, { message: 'Stok terlalu besar.' })
  stock!: number;

  @ApiPropertyOptional({ example: 'KOFFIE50', nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Kode voucer harus berupa teks.' })
  @MaxLength(64, { message: 'Kode voucer maksimal 64 karakter.' })
  voucherCode?: string | null;

  @ApiProperty({ example: 'Official Merchandise pNongki!' })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama merchant harus berupa teks.' })
  @MinLength(2, { message: 'Nama merchant minimal 2 karakter.' })
  @MaxLength(120, { message: 'Nama merchant maksimal 120 karakter.' })
  merchant!: string;

  @ApiProperty({
    example: 'https://cdn.pnongki.id/rewards/tumbler.webp',
    maxLength: 1000,
  })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'URL gambar reward harus berupa string.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message:
      'Gambar reward harus berupa URL HTTP/HTTPS valid dari R2 (bukan Base64).',
  })
  @MaxLength(1000, { message: 'URL gambar reward maksimal 1000 karakter.' })
  imageUrl!: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 600 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Deskripsi reward harus berupa teks.' })
  @MaxLength(600, { message: 'Deskripsi reward maksimal 600 karakter.' })
  description?: string | null;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean({ message: 'isActive harus berupa boolean.' })
  isActive?: boolean;
}

export class UpdateRewardDto {
  @ApiPropertyOptional({ example: 'Tumbler Stainless Edisi Baru' })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Judul reward harus berupa teks.' })
  @MinLength(3, { message: 'Judul reward minimal 3 karakter.' })
  @MaxLength(140, { message: 'Judul reward maksimal 140 karakter.' })
  title?: string;

  @ApiPropertyOptional({ enum: RewardType })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(RewardType, {
    message: 'rewardType harus berupa VOUCHER atau MERCHANDISE.',
  })
  rewardType?: RewardType;

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Biaya poin harus berupa bilangan bulat.' })
  @Min(1, { message: 'Biaya poin minimal 1.' })
  @Max(1000000, { message: 'Biaya poin terlalu besar.' })
  pointCost?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Stok harus berupa bilangan bulat.' })
  @Min(0, { message: 'Stok tidak boleh kurang dari 0.' })
  @Max(1000000, { message: 'Stok terlalu besar.' })
  stock?: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Kode voucer harus berupa teks.' })
  @MaxLength(64, { message: 'Kode voucer maksimal 64 karakter.' })
  voucherCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama merchant harus berupa teks.' })
  @MinLength(2, { message: 'Nama merchant minimal 2 karakter.' })
  @MaxLength(120, { message: 'Nama merchant maksimal 120 karakter.' })
  merchant?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'URL gambar reward harus berupa string.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message:
      'Gambar reward harus berupa URL HTTP/HTTPS valid dari R2 (bukan Base64).',
  })
  @MaxLength(1000, { message: 'URL gambar reward maksimal 1000 karakter.' })
  imageUrl?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }) => emptyStringToNull(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Deskripsi reward harus berupa teks.' })
  @MaxLength(600, { message: 'Deskripsi reward maksimal 600 karakter.' })
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean({ message: 'isActive harus berupa boolean.' })
  isActive?: boolean;
}

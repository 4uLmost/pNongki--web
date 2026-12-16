import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

const HTTP_URL_OPTIONS = {
  protocols: ['http', 'https'],
  require_protocol: true,
  require_tld: false,
};

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Reza Mahasiswa', minLength: 2, maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama harus berupa teks.' })
  @MinLength(2, { message: 'Nama lengkap minimal 2 karakter.' })
  @MaxLength(100, { message: 'Nama lengkap maksimal 100 karakter.' })
  name?: string;

  @ApiPropertyOptional({ example: 'Reza Mahasiswa', minLength: 2, maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Nama lengkap harus berupa teks.' })
  @MinLength(2, { message: 'Nama lengkap minimal 2 karakter.' })
  @MaxLength(100, { message: 'Nama lengkap maksimal 100 karakter.' })
  fullName?: string;

  @ApiPropertyOptional({ example: '081234567890', maxLength: 30, nullable: true })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : trimString(value)))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Nomor telepon harus berupa teks.' })
  @MaxLength(30, { message: 'Nomor telepon maksimal 30 karakter.' })
  phone?: string | null;

  @ApiPropertyOptional({ example: '081234567890', maxLength: 30, nullable: true })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : trimString(value)))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Nomor telepon harus berupa teks.' })
  @MaxLength(30, { message: 'Nomor telepon maksimal 30 karakter.' })
  phoneNumber?: string | null;

  @ApiPropertyOptional({
    example: 'Institut Teknologi Bandung',
    minLength: 2,
    maxLength: 120,
  })
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Kampus harus berupa teks.' })
  @MinLength(2, { message: 'Nama kampus minimal 2 karakter.' })
  @MaxLength(120, { message: 'Nama kampus maksimal 120 karakter.' })
  campus?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.pnongki.id/avatars/avatar.webp',
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : trimString(value)))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'avatarUrl harus berupa URL teks.' })
  @IsUrl(HTTP_URL_OPTIONS, {
    message:
      'avatarUrl harus berupa URL HTTP/HTTPS valid hasil unggah R2 (bukan Base64).',
  })
  @MaxLength(2048, { message: 'avatarUrl maksimal 2048 karakter.' })
  avatarUrl?: string | null;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const PG_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const HTTP_URL_OPTIONS = {
  protocols: ['http', 'https'],
  require_protocol: true,
  require_tld: false,
};

function emptyToUndefined(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

export class CreateBusinessClaimDto {
  @ApiPropertyOptional({
    example: '20000000-0000-0000-0000-000000000001',
    description: 'UUID tempat terdaftar yang diklaim',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyToUndefined(value),
  )
  @Matches(PG_UUID_REGEX, { message: 'placeId harus berupa UUID yang valid.' })
  placeId?: string;

  @ApiProperty({ example: 'Kopi Sahabat Kampus Ganesha', minLength: 2 })
  @IsString({ message: 'Nama bisnis harus berupa teks.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(2, { message: 'Nama bisnis minimal 2 karakter.' })
  @MaxLength(150, { message: 'Nama bisnis maksimal 150 karakter.' })
  businessName!: string;

  @ApiProperty({ example: 'Budi Santoso (Owner)', minLength: 2 })
  @IsString({ message: 'Nama penanggung jawab harus berupa teks.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(2, { message: 'Nama penanggung jawab minimal 2 karakter.' })
  @MaxLength(120, { message: 'Nama penanggung jawab maksimal 120 karakter.' })
  contactPerson!: string;

  @ApiProperty({ example: '081234567890', minLength: 8 })
  @IsString({ message: 'Nomor WhatsApp harus berupa teks.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(8, { message: 'Nomor WhatsApp minimal 8 digit.' })
  @MaxLength(30, { message: 'Nomor WhatsApp maksimal 30 karakter.' })
  whatsappNumber!: string;

  @ApiPropertyOptional({ example: '@kopisahabat.bdg' })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyToUndefined(value),
  )
  @IsString({ message: 'Tautan media sosial harus berupa teks.' })
  @MaxLength(300, { message: 'Tautan media sosial maksimal 300 karakter.' })
  socialMediaLink?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.pnongki.id/general/bukti-usaha.webp',
    description: 'URL bukti kepemilikan usaha (HTTP/HTTPS, bukan Base64)',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyToUndefined(value),
  )
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'proofUrl harus berupa URL HTTP/HTTPS yang valid (bukan Base64).',
  })
  @MaxLength(500, { message: 'proofUrl maksimal 500 karakter.' })
  proofUrl?: string;

  @ApiPropertyOptional({ example: 'NIB-1234567890' })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyToUndefined(value),
  )
  @IsString({ message: 'Nomor dokumen legal harus berupa teks.' })
  @MaxLength(120, { message: 'Nomor dokumen legal maksimal 120 karakter.' })
  legalDoc?: string;

  @ApiPropertyOptional({ example: 'reservasi, verified_badge' })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyToUndefined(value),
  )
  @IsString({ message: 'Layanan kemitraan harus berupa teks.' })
  @MaxLength(200, { message: 'Layanan kemitraan maksimal 200 karakter.' })
  partnershipType?: string;

  @ApiPropertyOptional({ example: 'Siap verifikasi outlet cabang Dago.' })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyToUndefined(value),
  )
  @IsString({ message: 'Catatan pengajuan harus berupa teks.' })
  @MaxLength(1000, { message: 'Catatan pengajuan maksimal 1000 karakter.' })
  notes?: string;
}

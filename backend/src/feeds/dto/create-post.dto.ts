import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const HTTP_URL_OPTIONS = {
  protocols: ['http', 'https'],
  require_protocol: true,
  require_tld: false,
};

const ALLOWED_POST_TYPES = [PostType.THREAD, PostType.HANGOUT] as const;

function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

export class CreatePostDto {
  @ApiProperty({
    example: 'WiFi di ruang indoor lantai 2 ngebut dan colokan ada di tiap meja.',
    minLength: 1,
    maxLength: 2000,
  })
  @IsString({ message: 'Isi postingan harus berupa teks.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(1, { message: 'Isi postingan wajib diisi.' })
  @MaxLength(2000, { message: 'Isi postingan maksimal 2000 karakter.' })
  content!: string;

  @ApiPropertyOptional({
    enum: ALLOWED_POST_TYPES,
    default: PostType.THREAD,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim().toUpperCase();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsIn(ALLOWED_POST_TYPES, {
    message: 'Tipe postingan harus berupa THREAD atau HANGOUT.',
  })
  postType?: PostType;

  @ApiPropertyOptional({
    example: '11111111-1111-4111-8111-111111111111',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyStringToUndefined(value),
  )
  @IsUUID('all', { message: 'placeId harus berupa UUID yang valid.' })
  placeId?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.pnongki.id/feeds/2026-12/foto.webp',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyStringToUndefined(value),
  )
  @IsUrl(HTTP_URL_OPTIONS, {
    message:
      'imageUrl harus berupa URL HTTP/HTTPS valid hasil unggah R2 (bukan Base64).',
  })
  @MaxLength(2048, { message: 'imageUrl maksimal 2048 karakter.' })
  imageUrl?: string;

  @ApiPropertyOptional({
    example: '2026-12-20T19:00:00.000Z',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyStringToUndefined(value),
  )
  @IsDateString({}, { message: 'hangoutTime harus berupa tanggal ISO valid.' })
  hangoutTime?: string;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 100,
    example: 4,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'slotCapacity harus berupa bilangan bulat.' })
  @Min(1, { message: 'slotCapacity minimal 1 orang.' })
  @Max(100, { message: 'slotCapacity maksimal 100 orang.' })
  slotCapacity?: number;

  @ApiPropertyOptional({
    example: 'https://wa.me/6281234567890',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === null ? undefined : emptyStringToUndefined(value),
  )
  @IsUrl(HTTP_URL_OPTIONS, {
    message: 'contactUrl harus berupa URL HTTP/HTTPS valid.',
  })
  @MaxLength(500, { message: 'contactUrl maksimal 500 karakter.' })
  contactUrl?: string;
}

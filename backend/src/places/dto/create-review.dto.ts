import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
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

function OptionalAspectScore(description: string) {
  return applyDecorators(
    ApiPropertyOptional({
      example: 5,
      minimum: 1,
      maximum: 5,
      nullable: true,
      description,
    }),
    IsOptional(),
    Transform(({ value }) => {
      if (value === undefined || value === null || value === '') {
        return value === '' ? null : value;
      }
      return typeof value === 'boolean' ? Number.NaN : Number(value);
    }),
    ValidateIf((_, value) => value !== undefined && value !== null),
    IsInt({ message: 'Skor aspek harus berupa bilangan bulat antara 1 sampai 5.' }),
    Min(1, { message: 'Skor aspek minimal 1.' }),
    Max(5, { message: 'Skor aspek maksimal 5.' }),
  );
}

export class UpsertReviewDto {
  @ApiProperty({
    example: 5,
    minimum: 1,
    maximum: 5,
    description: 'Skor rating tempat (bilangan bulat 1 sampai 5)',
  })
  @Transform(({ value }) =>
    typeof value === 'boolean' || value === null || value === ''
      ? Number.NaN
      : Number(value),
  )
  @IsInt({ message: 'Skor rating harus berupa bilangan bulat antara 1 sampai 5.' })
  @Min(1, { message: 'Skor rating minimal 1.' })
  @Max(5, { message: 'Skor rating maksimal 5.' })
  score!: number;

  @ApiProperty({
    example: 'WiFi cepat, stopkontak tersedia di setiap meja, nyaman untuk nugas.',
    minLength: 3,
    maxLength: 1000,
  })
  @IsString({ message: 'Teks ulasan harus berupa string.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(3, { message: 'Teks ulasan minimal 3 karakter.' })
  @MaxLength(1000, { message: 'Teks ulasan maksimal 1000 karakter.' })
  reviewText!: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['https://cdn.pnongki.id/reviews/sample.webp'],
  })
  @IsOptional()
  @IsArray({ message: 'photoUrls harus berupa daftar URL gambar.' })
  @ArrayMaxSize(4, { message: 'Maksimal 4 foto per ulasan.' })
  @IsUrl(
    { require_tld: false },
    { each: true, message: 'Setiap URL foto ulasan harus valid.' },
  )
  photoUrls?: string[];

  @ApiPropertyOptional({
    example: 'Bareng Teman',
    maxLength: 60,
    nullable: true,
    description: 'Pilihan teman berkunjung (opsional)',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === ''
      ? null
      : typeof value === 'string'
        ? value.trim() || null
        : value,
  )
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString({ message: 'Pilihan teman berkunjung harus berupa string.' })
  @MaxLength(60, {
    message: 'Pilihan teman berkunjung maksimal 60 karakter.',
  })
  visitWith?: string | null;

  @OptionalAspectScore('Skor aspek WiFi & Colokan (opsional, 1-5)')
  wifiScore?: number | null;

  @OptionalAspectScore('Skor aspek Suasana (opsional, 1-5)')
  atmosphereScore?: number | null;

  @OptionalAspectScore('Skor aspek Menu & Harga (opsional, 1-5)')
  valueScore?: number | null;

  @OptionalAspectScore('Skor aspek Pelayanan (opsional, 1-5)')
  serviceScore?: number | null;
}

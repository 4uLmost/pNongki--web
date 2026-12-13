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
} from 'class-validator';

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
}

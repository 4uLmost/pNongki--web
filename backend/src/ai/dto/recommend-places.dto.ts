import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class RecommendPlacesDto {
  @ApiProperty({
    minLength: 5,
    maxLength: 300,
    example: 'Kafe tenang untuk nugas dengan WiFi kencang dan colokan dekat Dago',
    description: 'Deskripsi kebutuhan spot nongkrong atau nugas dalam bahasa alami',
  })
  @IsString({ message: 'Prompt pencarian AI harus berupa teks.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(5, { message: 'Prompt pencarian AI minimal 5 karakter.' })
  @MaxLength(300, { message: 'Prompt pencarian AI maksimal 300 karakter.' })
  prompt!: string;

  @ApiPropertyOptional({
    maxLength: 80,
    example: 'Bandung',
    description: 'Opsional filter nama kota atau kawasan kandidat tempat',
  })
  @IsOptional()
  @IsString({ message: 'Parameter city harus berupa teks.' })
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  })
  @MaxLength(80, { message: 'Parameter city maksimal 80 karakter.' })
  city?: string;

  @ApiPropertyOptional({
    minimum: -90,
    maximum: 90,
    example: -6.8915,
    description: 'Garis lintang lokasi pengguna untuk perhitungan jarak Haversine',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Parameter latitude harus berupa angka koordinat.' })
  @Min(-90, { message: 'Parameter latitude minimal -90.' })
  @Max(90, { message: 'Parameter latitude maksimal 90.' })
  latitude?: number;

  @ApiPropertyOptional({
    minimum: -180,
    maximum: 180,
    example: 107.6107,
    description: 'Garis bujur lokasi pengguna untuk perhitungan jarak Haversine',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Parameter longitude harus berupa angka koordinat.' })
  @Min(-180, { message: 'Parameter longitude minimal -180.' })
  @Max(180, { message: 'Parameter longitude maksimal 180.' })
  longitude?: number;
}

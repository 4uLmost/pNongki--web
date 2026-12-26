import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimOptionalString = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

export class WritingChatMessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'], { message: 'Role pesan harus user atau assistant.' })
  role!: 'user' | 'assistant';

  @ApiProperty({ minLength: 1, maxLength: 2000 })
  @IsString({ message: 'Isi pesan riwayat harus berupa teks.' })
  @Transform(trimString)
  @MinLength(1, { message: 'Isi pesan riwayat tidak boleh kosong.' })
  @MaxLength(2000, { message: 'Isi pesan riwayat maksimal 2000 karakter.' })
  content!: string;
}

export class WritingAspectScoresDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  facilityScore?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  atmosphereScore?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  valueScore?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  serviceScore?: number;
}

export class WritingContextDto {
  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @Transform(trimOptionalString)
  @MaxLength(80)
  placeName?: string;

  @ApiPropertyOptional({ type: [String], maxItems: 6 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  categories?: string[];

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @Transform(trimOptionalString)
  @MaxLength(80)
  city?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @Transform(trimOptionalString)
  @MaxLength(80)
  district?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @Transform(trimOptionalString)
  @MaxLength(80)
  priceRange?: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @Transform(trimOptionalString)
  @MaxLength(200)
  address?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  overallScore?: number;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @Transform(trimOptionalString)
  @MaxLength(40)
  visitWith?: string;

  @ApiPropertyOptional({ type: WritingAspectScoresDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WritingAspectScoresDto)
  aspectScores?: WritingAspectScoresDto;
}

export class WritingAssistantDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 400,
    example: 'Suasana tenang, cocok buat nugas, banyak colokan, kopi enak harga mahasiswa',
    description: 'Instruksi atau poin-poin dari pengguna untuk menyusun/merevisi teks',
  })
  @IsString({ message: 'Instruksi AI harus berupa teks.' })
  @Transform(trimString)
  @MinLength(3, { message: 'Tuliskan minimal 3 karakter agar AI bisa membantu menyusun teks.' })
  @MaxLength(400, { message: 'Instruksi AI maksimal 400 karakter.' })
  prompt!: string;

  @ApiPropertyOptional({
    maxLength: 2000,
    description: 'Teks draf yang sudah ada di form sebelum membuka asisten AI',
  })
  @IsOptional()
  @IsString()
  @Transform(trimOptionalString)
  @MaxLength(2000, { message: 'Teks awal maksimal 2000 karakter.' })
  currentText?: string;

  @ApiPropertyOptional({
    type: [WritingChatMessageDto],
    maxItems: 8,
    description: 'Riwayat singkat percakapan multi-turn (maksimal 8 pesan terakhir)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8, { message: 'Riwayat percakapan maksimal 8 pesan.' })
  @ValidateNested({ each: true })
  @Type(() => WritingChatMessageDto)
  history?: WritingChatMessageDto[];

  @ApiPropertyOptional({
    type: WritingContextDto,
    description: 'Konteks tambahan dari form (nama tempat, kategori, kota, rating, dll.)',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => WritingContextDto)
  context?: WritingContextDto;
}

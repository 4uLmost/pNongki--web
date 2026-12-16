import { ApiPropertyOptional } from '@nestjs/swagger';
import { PostType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const ALLOWED_POST_TYPES = [PostType.THREAD, PostType.HANGOUT] as const;

export class QueryPostsDto {
  @ApiPropertyOptional({
    minimum: 1,
    default: 1,
    description: 'Nomor halaman linimasa Feeds',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Parameter page harus berupa bilangan bulat.' })
  @Min(1, { message: 'Parameter page minimal 1.' })
  page?: number;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 50,
    default: 10,
    description: 'Jumlah postingan per halaman',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Parameter limit harus berupa bilangan bulat.' })
  @Min(1, { message: 'Parameter limit minimal 1.' })
  @Max(50, { message: 'Parameter limit maksimal 50.' })
  limit?: number;

  @ApiPropertyOptional({
    enum: ALLOWED_POST_TYPES,
    description: 'Filter tipe postingan (THREAD atau HANGOUT)',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim().toUpperCase();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsIn(ALLOWED_POST_TYPES, {
    message: 'Parameter postType harus berupa THREAD atau HANGOUT.',
  })
  postType?: PostType;

  @ApiPropertyOptional({
    maxLength: 100,
    description: 'Kata kunci pencarian isi postingan, penulis, atau tempat',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsString({ message: 'Parameter search harus berupa teks.' })
  @MaxLength(100, { message: 'Parameter search maksimal 100 karakter.' })
  search?: string;
}

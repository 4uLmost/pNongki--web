import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({
    example: 'Setuju banget, kopi susunya juga enak dan murah!',
    minLength: 1,
    maxLength: 1000,
  })
  @IsString({ message: 'Isi komentar harus berupa teks.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(1, { message: 'Isi komentar wajib diisi.' })
  @MaxLength(1000, { message: 'Isi komentar maksimal 1000 karakter.' })
  message!: string;

  @ApiPropertyOptional({
    example: '22222222-2222-4222-8222-222222222222',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === null || value === undefined) return undefined;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed === '' ? undefined : trimmed;
    }
    return value;
  })
  @IsUUID('all', { message: 'parentId harus berupa UUID yang valid.' })
  parentId?: string;
}

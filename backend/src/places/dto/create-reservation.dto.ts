import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { emptyStringToUndefined } from './create-place.dto.js';

export class CreateReservationDto {
  @ApiPropertyOptional({ example: 'Raka Pratama', minLength: 2, maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Nama tamu harus berupa string.' })
  @MinLength(2, { message: 'Nama tamu minimal 2 karakter.' })
  @MaxLength(100, { message: 'Nama tamu maksimal 100 karakter.' })
  guestName?: string;

  @ApiPropertyOptional({ example: 'Institut Teknologi Bandung', maxLength: 120 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Nama kampus harus berupa string.' })
  @MaxLength(120, { message: 'Nama kampus maksimal 120 karakter.' })
  campus?: string;

  @ApiPropertyOptional({ example: '081234567890', maxLength: 40 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Nomor telepon harus berupa string.' })
  @MaxLength(40, { message: 'Nomor telepon maksimal 40 karakter.' })
  phone?: string;

  @ApiPropertyOptional({ example: '2026-12-20' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Tanggal reservasi harus berupa string.' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Format tanggal reservasi harus YYYY-MM-DD.',
  })
  reservationDate?: string;

  @ApiPropertyOptional({ example: '2026-12-20', description: 'Alias reservationDate' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Tanggal reservasi harus berupa string.' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Format tanggal reservasi harus YYYY-MM-DD.',
  })
  date?: string;

  @ApiPropertyOptional({ example: '14:00' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Jam reservasi harus berupa string.' })
  @Matches(/^\d{2}:\d{2}$/, {
    message: 'Format jam reservasi harus HH:mm.',
  })
  reservationTime?: string;

  @ApiPropertyOptional({ example: '14:00', description: 'Alias reservationTime' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Jam reservasi harus berupa string.' })
  @Matches(/^\d{2}:\d{2}$/, {
    message: 'Format jam reservasi harus HH:mm.',
  })
  time?: string;

  @ApiProperty({ example: 4, minimum: 1, maximum: 50 })
  @Type(() => Number)
  @IsInt({ message: 'Jumlah tamu harus berupa bilangan bulat.' })
  @Min(1, { message: 'Jumlah tamu minimal 1 orang.' })
  @Max(50, { message: 'Jumlah tamu maksimal 50 orang.' })
  guestsCount!: number;

  @ApiPropertyOptional({ example: 'Meja dengan stopkontak dekat jendela', maxLength: 500 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Catatan kebutuhan harus berupa string.' })
  @MaxLength(500, { message: 'Catatan kebutuhan maksimal 500 karakter.' })
  needs?: string;

  @ApiPropertyOptional({ example: 'indoor', maxLength: 40 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Area tempat duduk harus berupa string.' })
  @MaxLength(40, { message: 'Area tempat duduk maksimal 40 karakter.' })
  seatingArea?: string;

  @ApiPropertyOptional({ example: 'Butuh colokan listrik', maxLength: 400 })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsString({ message: 'Permintaan khusus harus berupa string.' })
  @MaxLength(400, { message: 'Permintaan khusus maksimal 400 karakter.' })
  specialRequests?: string;
}

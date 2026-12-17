import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PlaceStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class ModeratePlaceDto {
  @ApiProperty({ enum: PlaceStatus, example: 'APPROVED' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(PlaceStatus, {
    message: 'status harus berupa PENDING, APPROVED, atau REJECTED.',
  })
  status!: PlaceStatus;

  @ApiPropertyOptional({
    example: 'Koordinat lokasi belum akurat, mohon periksa pin peta.',
    maxLength: 500,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsString({ message: 'notes harus berupa teks.' })
  @MaxLength(500, { message: 'notes maksimal 500 karakter.' })
  notes?: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PartnershipStatus } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class ModeratePartnershipDto {
  @ApiProperty({ enum: PartnershipStatus, example: 'APPROVED' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(PartnershipStatus, {
    message:
      'partnershipStatus harus berupa NONE, PENDING, APPROVED, atau REJECTED.',
  })
  partnershipStatus!: PartnershipStatus;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean({ message: 'isPartner harus berupa boolean.' })
  isPartner?: boolean;

  @ApiPropertyOptional({
    example: 'Berkas NIB valid dan lokasi telah terverifikasi.',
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

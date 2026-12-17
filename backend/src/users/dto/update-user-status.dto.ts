import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateUserStatusDto {
  @ApiProperty({ example: false })
  @IsBoolean({ message: 'isActive harus berupa boolean.' })
  isActive!: boolean;

  @ApiPropertyOptional({
    example: 'Pelanggaran berulang terhadap panduan komunitas.',
    maxLength: 300,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsString({ message: 'reason harus berupa teks.' })
  @MaxLength(300, { message: 'reason maksimal 300 karakter.' })
  reason?: string;
}

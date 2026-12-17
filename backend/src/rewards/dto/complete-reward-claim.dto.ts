import { ApiPropertyOptional } from '@nestjs/swagger';
import { ClaimStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CompleteRewardClaimDto {
  @ApiPropertyOptional({
    example: 'MCH-AB12CD34',
    description: 'Opsional verifikasi kecocokan kode klaim sebelum menyelesaikan antrean',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString({ message: 'claimCode harus berupa teks.' })
  @MaxLength(64, { message: 'claimCode maksimal 64 karakter.' })
  claimCode?: string;

  @ApiPropertyOptional({
    enum: ClaimStatus,
    default: ClaimStatus.COMPLETED,
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(ClaimStatus, {
    message: 'status harus berupa MENUNGGU_PENGAMBILAN, COMPLETED, atau EXPIRED.',
  })
  status?: ClaimStatus;
}

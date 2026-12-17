import { ApiPropertyOptional } from '@nestjs/swagger';
import { ReservationStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, Matches } from 'class-validator';

const ALLOWED_RESERVATION_STATUSES = [
  ReservationStatus.CONFIRMED,
  ReservationStatus.COMPLETED,
  ReservationStatus.CANCELLED,
] as const;

export class QueryReservationsDto {
  @ApiPropertyOptional({
    enum: ReservationStatus,
    example: ReservationStatus.CONFIRMED,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const clean = value.trim().toUpperCase();
    return clean === '' || clean === 'ALL' ? undefined : clean;
  })
  @IsIn(ALLOWED_RESERVATION_STATUSES, {
    message: 'Status filter harus CONFIRMED, COMPLETED, atau CANCELLED.',
  })
  status?: ReservationStatus;

  @ApiPropertyOptional({ example: '2026-12-20' })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const clean = value.trim();
    return clean === '' ? undefined : clean;
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Format filter tanggal harus YYYY-MM-DD.',
  })
  date?: string;
}

import { ApiProperty } from '@nestjs/swagger';
import { ReservationStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsIn } from 'class-validator';

const ALLOWED_RESERVATION_STATUSES = [
  ReservationStatus.CONFIRMED,
  ReservationStatus.COMPLETED,
  ReservationStatus.CANCELLED,
] as const;

export class UpdateReservationStatusDto {
  @ApiProperty({
    enum: ReservationStatus,
    example: ReservationStatus.COMPLETED,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(ALLOWED_RESERVATION_STATUSES, {
    message: 'Status reservasi harus CONFIRMED, COMPLETED, atau CANCELLED.',
  })
  status!: ReservationStatus;
}

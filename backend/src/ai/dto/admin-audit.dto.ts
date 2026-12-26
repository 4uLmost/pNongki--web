import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class AdminAuditDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'ID atau slug tempat yang sedang diaudit Admin',
  })
  @IsString({ message: 'ID tempat harus berupa teks.' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty({ message: 'ID tempat wajib diisi.' })
  @MaxLength(120, { message: 'ID tempat tidak valid.' })
  placeId!: string;

  @ApiPropertyOptional({
    enum: ['place', 'partnership'],
    default: 'place',
    description: 'Konteks pemeriksaan: pengajuan tempat reguler atau kemitraan bisnis',
  })
  @IsOptional()
  @IsIn(['place', 'partnership'], { message: 'Mode audit harus place atau partnership.' })
  mode?: 'place' | 'partnership';
}

import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { trimString } from './create-place.dto.js';

export class ReplyReviewDto {
  @ApiProperty({
    example: 'Terima kasih atas ulasannya! Kami sudah menambah stopkontak di area lantai 2.',
    minLength: 3,
    maxLength: 1000,
    description: 'Teks balasan resmi pengelola/owner tempat terhadap ulasan pengunjung',
  })
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Balasan ulasan harus berupa teks.' })
  @MinLength(3, { message: 'Balasan ulasan minimal 3 karakter.' })
  @MaxLength(1000, { message: 'Balasan ulasan maksimal 1000 karakter.' })
  ownerReply!: string;
}

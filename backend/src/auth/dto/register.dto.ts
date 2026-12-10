import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'mahasiswa@kampus.ac.id' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 128, example: 'Password123!' })
  @IsString()
  @MinLength(8, { message: 'Kata sandi minimal 8 karakter.' })
  @MaxLength(128)
  password!: string;

  @ApiProperty({ maxLength: 120, example: 'Nama Lengkap Mahasiswa' })
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi.' })
  @MaxLength(120)
  fullName!: string;

  @ApiPropertyOptional({
    maxLength: 120,
    example: 'Institut Teknologi Bandung',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  campus?: string;

  @ApiPropertyOptional({ maxLength: 30, example: '081234567890' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phoneNumber?: string;
}

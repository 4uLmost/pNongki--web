import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateAdminUserDto {
  @ApiProperty({ example: 'kurator@admin.pnongki' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(150, { message: 'Email maksimal 150 karakter.' })
  email!: string;

  @ApiProperty({ example: 'Password123!', minLength: 8 })
  @IsString({ message: 'Kata sandi harus berupa teks.' })
  @MinLength(8, { message: 'Kata sandi minimal 8 karakter.' })
  @MaxLength(128, { message: 'Kata sandi maksimal 128 karakter.' })
  password!: string;

  @ApiProperty({ example: 'Admin Kurator Baru', minLength: 2 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Nama admin harus berupa teks.' })
  @MinLength(2, { message: 'Nama admin minimal 2 karakter.' })
  @MaxLength(100, { message: 'Nama admin maksimal 100 karakter.' })
  name!: string;
}

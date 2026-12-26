import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'pengguna@gmail.com' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 128, example: 'PasswordBaru123!' })
  @IsString()
  @MinLength(8, { message: 'Kata sandi baru minimal 8 karakter.' })
  @MaxLength(128)
  newPassword!: string;

  @ApiProperty({ minLength: 8, maxLength: 128, example: 'PasswordBaru123!' })
  @IsString()
  @MinLength(8, { message: 'Konfirmasi kata sandi minimal 8 karakter.' })
  @MaxLength(128)
  confirmPassword!: string;
}

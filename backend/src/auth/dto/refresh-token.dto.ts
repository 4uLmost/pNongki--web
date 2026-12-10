import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token JWT aktif' })
  @IsString()
  @IsNotEmpty({ message: 'Refresh token wajib diisi.' })
  refreshToken!: string;
}

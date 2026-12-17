import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class QueryAdminUsersDto {
  @ApiPropertyOptional({ example: 'mahasiswa' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'search harus berupa teks.' })
  @MaxLength(100, { message: 'search maksimal 100 karakter.' })
  search?: string;

  @ApiPropertyOptional({ enum: ['ALL', ...Object.values(UserRole)] })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(['ALL', ...Object.values(UserRole)], {
    message: 'role filter tidak valid.',
  })
  role?: 'ALL' | UserRole;

  @ApiPropertyOptional({ enum: ['all', 'active', 'suspended'] })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn(['all', 'active', 'suspended'], {
    message: 'status filter harus berupa all, active, atau suspended.',
  })
  status?: 'all' | 'active' | 'suspended';
}

import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum } from 'class-validator';

export class UpdateUserRoleDto {
  @ApiProperty({ enum: UserRole, example: 'OWNER' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(UserRole, {
    message: 'role harus berupa MAHASISWA, OWNER, ADMIN, atau SUPER_ADMIN.',
  })
  role!: UserRole;
}

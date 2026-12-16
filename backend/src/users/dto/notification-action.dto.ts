import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsOptional,
  Matches,
} from 'class-validator';

const PG_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class NotificationActionDto {
  @ApiPropertyOptional({ description: 'UUID satu notifikasi target' })
  @IsOptional()
  @Matches(PG_UUID_REGEX, { message: 'notifId harus berupa UUID yang valid.' })
  notifId?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Daftar UUID notifikasi target',
  })
  @IsOptional()
  @IsArray({ message: 'notifIds harus berupa array UUID.' })
  @Matches(PG_UUID_REGEX, {
    each: true,
    message: 'Setiap item notifIds harus berupa UUID yang valid.',
  })
  notifIds?: string[];

  @ApiPropertyOptional({
    description: 'Tandai seluruh notifikasi pengguna sebagai sudah dibaca',
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean({ message: 'markAll harus berupa boolean.' })
  markAll?: boolean;

  @ApiPropertyOptional({
    description: 'Hapus seluruh notifikasi pengguna',
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean({ message: 'deleteAll harus berupa boolean.' })
  deleteAll?: boolean;
}

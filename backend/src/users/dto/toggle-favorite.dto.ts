import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

const PG_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ToggleFavoriteDto {
  @ApiProperty({ description: 'UUID tempat yang ingin difavoritkan atau dihapus' })
  @Matches(PG_UUID_REGEX, { message: 'ID tempat harus berupa UUID yang valid.' })
  placeId!: string;
}

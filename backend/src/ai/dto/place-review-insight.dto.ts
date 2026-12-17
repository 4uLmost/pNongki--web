import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { transformBooleanInput } from '../../places/dto/create-place.dto.js';

export class PlaceReviewInsightDto {
  @ApiPropertyOptional({
    default: false,
    description: 'Paksa pembaruan analisis Gemini meski tidak ada ulasan baru (tunduk pada jeda aman cooldown)',
  })
  @IsOptional()
  @Transform(({ value }) => transformBooleanInput(value))
  @IsBoolean({ message: 'forceRefresh harus berupa boolean.' })
  forceRefresh?: boolean;
}

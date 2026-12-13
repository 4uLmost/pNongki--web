import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, Max, Min } from 'class-validator';

export class PlaceDetailQueryDto {
  @ApiPropertyOptional({
    example: -6.8915,
    description: 'Latitude titik acuan untuk menghitung jarak Haversine',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Latitude harus berupa angka valid.' })
  @Min(-90)
  @Max(90)
  lat?: number;

  @ApiPropertyOptional({
    example: 107.6107,
    description: 'Longitude titik acuan untuk menghitung jarak Haversine',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Longitude harus berupa angka valid.' })
  @Min(-180)
  @Max(180)
  lng?: number;
}

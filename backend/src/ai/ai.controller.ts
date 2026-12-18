import { Body, Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { Throttle } from '../common/guards/rate-limit.guard.js';
import { AiService } from './ai.service.js';
import { RecommendPlacesDto } from './dto/recommend-places.dto.js';

@ApiTags('AI')
@Controller('ai')
export class AiController {
  constructor(@Inject(AiService) private readonly aiService: AiService) {}

  @Post('recommend')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Rekomendasi tempat berbasis bahasa alami (Gemini AI)',
    description:
      'Menganalisis prompt pengguna terhadap katalog tempat APPROVED dari database dengan validasi anti-halusinasi, caching 5 menit, dan graceful fallback.',
  })
  @ApiOkResponse({ description: 'Daftar rekomendasi tempat terverifikasi beserta skor kecocokan' })
  @ApiBadRequestResponse({ description: 'Prompt atau koordinat tidak valid' })
  @ApiTooManyRequestsResponse({ description: 'Melebihi batas 10 permintaan AI per menit' })
  recommend(@Body() dto: RecommendPlacesDto) {
    return this.aiService.recommendPlaces(dto);
  }
}

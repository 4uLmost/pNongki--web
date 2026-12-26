import { Body, Controller, HttpCode, HttpStatus, Inject, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { RecommendPlacesDto } from './dto/recommend-places.dto.js';
import { WritingAssistantDto } from './dto/writing-assistant.dto.js';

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

  @Post('assist/place-description')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Asisten AI penyusun deskripsi tempat (multi-turn)',
    description:
      'Menyusun atau merevisi draf deskripsi singkat tempat (maks. 350 karakter) berdasarkan instruksi dan konteks form.',
  })
  @ApiOkResponse({ description: 'Draf deskripsi tempat siap pakai beserta balasan singkat AI' })
  @ApiBadRequestResponse({ description: 'Instruksi atau riwayat percakapan tidak valid' })
  @ApiUnauthorizedResponse({ description: 'Wajib login terlebih dahulu' })
  @ApiTooManyRequestsResponse({ description: 'Melebihi batas 15 permintaan AI per menit' })
  assistPlaceDescription(@Body() dto: WritingAssistantDto) {
    return this.aiService.assistWriting('place-description', dto);
  }
}

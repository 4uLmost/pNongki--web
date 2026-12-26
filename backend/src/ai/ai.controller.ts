import { Body, Controller, HttpCode, HttpStatus, Inject, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Throttle } from '../common/guards/rate-limit.guard.js';
import { AiService } from './ai.service.js';
import { AdminAuditDto } from './dto/admin-audit.dto.js';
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

  @Post('assist/review')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Asisten AI penyusun ulasan tempat (multi-turn)',
    description:
      'Menyusun atau merevisi draf ulasan pengunjung (maks. 1000 karakter) selaras dengan rating dan pengalaman pengguna.',
  })
  @ApiOkResponse({ description: 'Draf ulasan pengunjung siap pakai beserta balasan singkat AI' })
  @ApiBadRequestResponse({ description: 'Instruksi atau riwayat percakapan tidak valid' })
  @ApiUnauthorizedResponse({ description: 'Wajib login terlebih dahulu' })
  @ApiTooManyRequestsResponse({ description: 'Melebihi batas 15 permintaan AI per menit' })
  assistReview(@Body() dto: WritingAssistantDto) {
    return this.aiService.assistWriting('review', dto);
  }

  @Post('assist/thread')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Asisten AI penyusun utas komunitas feeds (multi-turn)',
    description:
      'Menyusun atau merevisi draf utas komunitas (maks. 2000 karakter) untuk halaman feeds.',
  })
  @ApiOkResponse({ description: 'Draf utas komunitas siap pakai beserta balasan singkat AI' })
  @ApiBadRequestResponse({ description: 'Instruksi atau riwayat percakapan tidak valid' })
  @ApiUnauthorizedResponse({ description: 'Wajib login terlebih dahulu' })
  @ApiTooManyRequestsResponse({ description: 'Melebihi batas 15 permintaan AI per menit' })
  assistThread(@Body() dto: WritingAssistantDto) {
    return this.aiService.assistWriting('thread', dto);
  }

  @Post('assist/admin-audit')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Asisten AI audit & moderasi pengajuan tempat/kemitraan (khusus Admin)',
    description:
      'Memeriksa kelengkapan data, potensi spam/testing, duplikat di database, serta menyusun draf catatan moderasi untuk Admin.',
  })
  @ApiOkResponse({ description: 'Hasil evaluasi audit, daftar catatan risiko, potensi duplikat, dan draf catatan' })
  @ApiBadRequestResponse({ description: 'Payload audit tidak valid' })
  @ApiUnauthorizedResponse({ description: 'Wajib login terlebih dahulu' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  @ApiTooManyRequestsResponse({ description: 'Melebihi batas 15 permintaan AI per menit' })
  assistAdminAudit(@Body() dto: AdminAuditDto) {
    return this.aiService.auditPlaceSubmission(dto);
  }
}

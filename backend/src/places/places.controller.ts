import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import {
  type AiReviewInsightResponse,
  AiService,
} from '../ai/ai.service.js';
import { PlaceReviewInsightDto } from '../ai/dto/place-review-insight.dto.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import {
  CreateAdminPromotionDto,
  UpdateAdminPromotionDto,
} from './dto/admin-promotion.dto.js';
import { CreatePlaceDto } from './dto/create-place.dto.js';
import { CreatePromotionDto } from './dto/create-promotion.dto.js';
import { ModeratePartnershipDto } from './dto/moderate-partnership.dto.js';
import { ModeratePlaceDto } from './dto/moderate-place.dto.js';
import { UpsertReviewDto } from './dto/create-review.dto.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { PlaceDetailQueryDto } from './dto/place-detail-query.dto.js';
import { QueryPlacesDto } from './dto/query-places.dto.js';
import { QueryReservationsDto } from './dto/query-reservations.dto.js';
import { ReplyReviewDto } from './dto/reply-review.dto.js';
import { UpdatePlaceDto } from './dto/update-place.dto.js';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto.js';
import {
  type AdminPlaceReviewItem,
  type CreatePlaceResponse,
  type DeletePlaceResponse,
  type DeletePlaceReviewResponse,
  type PaginatedPlacesResponse,
  type PlaceReviewItem,
  type PromotionItem,
  type PublicPlaceItem,
  type ReservationItem,
  type UpsertPlaceReviewResponse,
  PlacesService,
} from './places.service.js';

@ApiTags('Places')
@Controller('places')
export class PlacesController {
  constructor(
    @Inject(PlacesService) private readonly placesService: PlacesService,
    @Inject(AiService) private readonly aiService: AiService,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'Daftar tempat publik (APPROVED) dengan paginasi, filter, dan jarak Haversine',
  })
  @ApiOkResponse({
    description:
      'Daftar tempat terpaginasi beserta metadata halaman dan koordinat asal Haversine',
  })
  async getPlaces(
    @Query() query: QueryPlacesDto,
  ): Promise<PaginatedPlacesResponse> {
    return this.placesService.findAll(query);
  }

  @Get('my')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar tempat milik pengguna atau Owner saat ini (ownerId/addedById)',
  })
  @ApiOkResponse({ description: 'Daftar tempat yang dimiliki atau diajukan pengguna' })
  async getMyPlaces(
    @CurrentUser() user?: AuthenticatedUser,
    @Query('userId') userId?: string,
  ): Promise<PublicPlaceItem[]> {
    return this.placesService.findMyPlaces(user?.sub ?? userId);
  }

  @Get('admin/list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar seluruh tempat untuk kurasi & moderasi Admin/Super Admin',
  })
  @ApiOkResponse({
    description: 'Daftar tempat beserta metadata pengaju dan klaim bisnis',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  async getAdminPlaces(
    @Query('status') status?: string,
    @Query('partnershipStatus') partnershipStatus?: string,
  ): Promise<PublicPlaceItem[]> {
    return this.placesService.findAdminPlaces(status, partnershipStatus);
  }

  @Get('promotions/active')
  @ApiOperation({
    summary: 'Daftar banner promosi Hero Beranda yang aktif dan disetujui (publik)',
  })
  @ApiOkResponse({ description: 'Daftar banner promosi aktif untuk Beranda' })
  async getActivePromotions(): Promise<PromotionItem[]> {
    return this.placesService.findActivePromotions();
  }

  @Get('admin/reviews')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar seluruh ulasan tempat untuk moderasi konten Admin/Super Admin',
  })
  @ApiOkResponse({ description: 'Daftar ulasan beserta nama tempat dan penulis' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  async getAdminReviews(
    @Query('search') search?: string,
  ): Promise<AdminPlaceReviewItem[]> {
    return this.placesService.findAdminReviews(search);
  }

  @Delete('admin/reviews/:reviewId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Hapus ulasan tempat yang melanggar aturan oleh Admin/Super Admin',
  })
  @ApiOkResponse({ description: 'Ulasan dihapus dan rating tempat dihitung ulang' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Ulasan tidak ditemukan' })
  async deleteAdminReview(
    @Param('reviewId') reviewId: string,
  ): Promise<DeletePlaceReviewResponse & { reviewId: string }> {
    return this.placesService.deleteAdminReview(reviewId);
  }

  @Get('admin/promotions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar pengajuan dan banner CMS promosi untuk Admin/Super Admin',
  })
  @ApiOkResponse({ description: 'Daftar banner promosi terurut terbaru' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  async getAdminPromotions(
    @Query('status') status?: string,
    @Query('search') search?: string,
  ): Promise<PromotionItem[]> {
    return this.placesService.findAdminPromotions(status, search);
  }

  @Post('admin/promotions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Buat banner CMS Hero Beranda baru secara langsung oleh Admin',
  })
  @ApiCreatedResponse({ description: 'Banner promosi berhasil disimpan' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  async createAdminPromotion(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateAdminPromotionDto,
  ): Promise<PromotionItem> {
    return this.placesService.createAdminPromotion(user, body);
  }

  @Patch('admin/promotions/:promoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Moderasi (APPROVED/REJECTED/EXPIRED) dan sunting CMS banner promosi',
  })
  @ApiOkResponse({ description: 'Banner promosi berhasil diperbarui' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Banner promosi tidak ditemukan' })
  async updateAdminPromotion(
    @Param('promoId') promoId: string,
    @Body() body: UpdateAdminPromotionDto,
  ): Promise<PromotionItem> {
    return this.placesService.updateAdminPromotion(promoId, body);
  }

  @Delete('admin/promotions/:promoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hapus banner promosi oleh Admin/Super Admin' })
  @ApiOkResponse({ description: 'Banner promosi berhasil dihapus' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Banner promosi tidak ditemukan' })
  async deleteAdminPromotion(
    @Param('promoId') promoId: string,
  ): Promise<{ deleted: boolean; id: string }> {
    return this.placesService.deleteAdminPromotion(promoId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Detail lengkap tempat (operasional, galeri, menu) melalui Prisma',
  })
  @ApiOkResponse({ description: 'Data lengkap tempat beserta jarak Haversine' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  @ApiBadRequestResponse({ description: 'Parameter koordinat tidak valid' })
  async getPlaceById(
    @Param('id') id: string,
    @Query() query: PlaceDetailQueryDto,
  ): Promise<PublicPlaceItem> {
    return this.placesService.findOne(id, query);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Ajukan tempat baru (status PENDING) dengan transaksi gamifikasi +50 XP & notifikasi',
  })
  @ApiCreatedResponse({
    description:
      'Tempat tersimpan dengan status PENDING dan pembuat mendapat +50 XP & +50 Poin Hadiah',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiBadRequestResponse({ description: 'Data pengajuan tempat tidak valid' })
  async createPlace(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreatePlaceDto,
  ): Promise<CreatePlaceResponse> {
    return this.placesService.create(user.sub, body);
  }

  @Post(':id/partnership')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ajukan kemitraan resmi pada tempat terdaftar' })
  @ApiOkResponse({ description: 'Pengajuan kemitraan tercatat dengan status PENDING' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async applyPartnership(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ): Promise<PublicPlaceItem> {
    return this.placesService.applyPartnership(id, user.sub, body);
  }

  @Put(':id/partnership-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Moderasi klaim kemitraan oleh Admin/Super Admin (atomik naikkan peran OWNER & tautkan ownerId)',
  })
  @ApiOkResponse({ description: 'Status kemitraan & peran pemilik diperbarui atomik' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  @ApiBadRequestResponse({ description: 'Payload status kemitraan tidak valid' })
  async updatePartnershipStatus(
    @Param('id') id: string,
    @Body() body: ModeratePartnershipDto,
  ): Promise<PublicPlaceItem> {
    return this.placesService.updatePartnershipStatus(id, body);
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Moderasi pengajuan tempat baru (APPROVED/REJECTED) beserta catatan & notifikasi pengaju',
  })
  @ApiOkResponse({ description: 'Status publikasi tempat diperbarui beserta notifikasi' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  @ApiBadRequestResponse({ description: 'Status moderasi tidak valid' })
  async updatePlaceStatus(
    @Param('id') id: string,
    @Body() body: ModeratePlaceDto,
  ): Promise<PublicPlaceItem & { moderationNote: string | null }> {
    return this.placesService.updateStatus(id, body);
  }

  @Delete(':id/partnership')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Hapus atau batalkan status kemitraan oleh pengaju/owner terkait atau Admin',
  })
  @ApiOkResponse({ description: 'Kemitraan dihapus dan peran disinkronkan ulang' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Tidak berhak mencabut kemitraan tempat ini' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async deletePartnership(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('userId') userId?: string,
  ): Promise<{ success: boolean; roleReverted: boolean }> {
    return this.placesService.deletePartnership(id, user, userId);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Perbarui data tempat oleh pembuat asli (reset status PENDING), Owner terkait, atau Admin',
  })
  @ApiOkResponse({ description: 'Profil tempat berhasil diperbarui' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description:
      'Hanya pembuat tempat, Owner tempat terkait, atau Admin/Super Admin yang diizinkan',
  })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  @ApiBadRequestResponse({ description: 'Payload pembaruan tidak valid' })
  async updatePlace(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdatePlaceDto,
  ): Promise<PublicPlaceItem> {
    return this.placesService.update(id, user, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Hapus tempat oleh pembuat asli, Admin, atau Super Admin',
  })
  @ApiOkResponse({ description: 'Tempat berhasil dihapus' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description: 'Hanya pembuat tempat atau Admin/Super Admin yang diizinkan',
  })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async deletePlace(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DeletePlaceResponse> {
    return this.placesService.delete(id, user);
  }

  @Get(':id/reviews')
  @ApiOperation({ summary: 'Daftar ulasan pengunjung sebuah tempat' })
  @ApiOkResponse({ description: 'Daftar ulasan terurut terbaru' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async getPlaceReviews(@Param('id') id: string): Promise<PlaceReviewItem[]> {
    return this.placesService.findPlaceReviews(id);
  }

  @Post(':id/reviews')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Kirim ulasan baru (+20 XP & +20 Poin Hadiah atomik) atau perbarui ulasan',
  })
  @ApiCreatedResponse({
    description: 'Ulasan tersimpan, rating tempat dan gamifikasi terhitung atomik',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiBadRequestResponse({ description: 'Skor di luar 1-5 atau teks tidak valid' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async addPlaceReview(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpsertReviewDto,
  ): Promise<UpsertPlaceReviewResponse> {
    return this.placesService.upsertPlaceReview(id, user.sub, body);
  }

  @Put(':id/reviews')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perbarui ulasan pengguna yang sudah ada pada tempat' })
  @ApiOkResponse({ description: 'Ulasan dan rating tempat diperbarui atomik' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiBadRequestResponse({ description: 'Skor di luar 1-5 atau teks tidak valid' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async updatePlaceReview(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpsertReviewDto,
  ): Promise<UpsertPlaceReviewResponse> {
    return this.placesService.upsertPlaceReview(id, user.sub, body);
  }

  @Delete(':id/reviews/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hapus ulasan milik pengguna saat ini' })
  @ApiOkResponse({ description: 'Ulasan dihapus dan rating tempat dihitung ulang' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiNotFoundResponse({ description: 'Tempat atau ulasan tidak ditemukan' })
  async deleteMyPlaceReview(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DeletePlaceReviewResponse> {
    return this.placesService.deleteMyPlaceReview(id, user.sub);
  }

  @Get(':id/reservations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar reservasi meja tempat milik Owner/Admin (mendukung filter status & tanggal)',
  })
  @ApiOkResponse({ description: 'Daftar reservasi meja terurut terbaru' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description: 'Hanya Owner tempat terkait atau Admin/Super Admin yang diizinkan',
  })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async getPlaceReservations(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryReservationsDto,
  ): Promise<ReservationItem[]> {
    return this.placesService.findPlaceReservations(id, user, query);
  }

  @Post(':id/reservations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat reservasi meja baru oleh pengguna terautentikasi' })
  @ApiCreatedResponse({ description: 'Reservasi meja tersimpan permanen' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiBadRequestResponse({ description: 'Data reservasi tidak valid' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async createReservation(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateReservationDto,
  ): Promise<ReservationItem> {
    return this.placesService.createReservation(id, user.sub, body);
  }

  @Patch(':id/reservations/:resId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Perbarui status reservasi meja (CONFIRMED/COMPLETED/CANCELLED) oleh Owner/Admin',
  })
  @ApiOkResponse({ description: 'Status reservasi diperbarui permanen di database' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description: 'Hanya Owner tempat terkait atau Admin/Super Admin yang diizinkan',
  })
  @ApiBadRequestResponse({ description: 'Status reservasi tidak valid' })
  @ApiNotFoundResponse({ description: 'Tempat atau reservasi tidak ditemukan' })
  async updateReservationStatus(
    @Param('id') id: string,
    @Param('resId') resId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateReservationStatusDto,
  ): Promise<ReservationItem> {
    return this.placesService.updateReservationStatus(id, resId, user, body);
  }

  @Patch(':id/reviews/:reviewId/reply')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tambahkan atau perbarui balasan resmi Owner terhadap ulasan pengunjung',
  })
  @ApiOkResponse({ description: 'Balasan resmi Owner tersimpan permanen' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description: 'Hanya Owner tempat terkait atau Admin/Super Admin yang diizinkan',
  })
  @ApiBadRequestResponse({ description: 'Teks balasan tidak valid' })
  @ApiNotFoundResponse({ description: 'Tempat atau ulasan tidak ditemukan' })
  async replyToPlaceReview(
    @Param('id') id: string,
    @Param('reviewId') reviewId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ReplyReviewDto,
  ): Promise<PlaceReviewItem> {
    return this.placesService.replyToReview(id, reviewId, user, body);
  }

  @Get(':id/promotions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar riwayat pengajuan promosi Hero Banner milik Owner tempat terkait',
  })
  @ApiOkResponse({ description: 'Daftar promosi terurut terbaru' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description: 'Hanya Owner tempat terkait atau Admin/Super Admin yang diizinkan',
  })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async getPlacePromotions(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PromotionItem[]> {
    return this.placesService.findPlacePromotions(id, user);
  }

  @Post(':id/promotions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ajukan promosi Hero Banner baru (status awal PENDING untuk review Admin)',
  })
  @ApiCreatedResponse({ description: 'Pengajuan promosi banner tersimpan dengan status PENDING' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description: 'Hanya Owner tempat terkait atau Admin/Super Admin yang diizinkan',
  })
  @ApiBadRequestResponse({ description: 'Data pengajuan promosi atau rentang tanggal tidak valid' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async createPlacePromotion(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreatePromotionDto,
  ): Promise<PromotionItem> {
    return this.placesService.createPromotion(id, user, body);
  }

  @Post(':id/ai-insight')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Analisis AI Review Insight (Gemini) terhadap maksimal 30 ulasan terbaru dengan cache basis data',
  })
  @ApiOkResponse({
    description:
      'Ringkasan sentimen, keunggulan, kelemahan, dan rekomendasi aksi berbasis ulasan pengunjung',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description: 'Hanya Owner tempat terkait atau Admin/Super Admin yang diizinkan',
  })
  @ApiTooManyRequestsResponse({
    description: 'Permintaan forceRefresh terlalu cepat sebelum jeda aman berakhir',
  })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  async generatePlaceReviewInsight(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: PlaceReviewInsightDto,
  ): Promise<AiReviewInsightResponse> {
    return this.aiService.generatePlaceReviewInsight(id, user, body);
  }
}

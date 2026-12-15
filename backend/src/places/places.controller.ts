import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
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
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreatePlaceDto } from './dto/create-place.dto.js';
import { UpsertReviewDto } from './dto/create-review.dto.js';
import { PlaceDetailQueryDto } from './dto/place-detail-query.dto.js';
import { QueryPlacesDto } from './dto/query-places.dto.js';
import {
  type CreatePlaceResponse,
  type DeletePlaceResponse,
  type DeletePlaceReviewResponse,
  type PaginatedPlacesResponse,
  type PlaceItem,
  type PlaceReviewItem,
  type PublicPlaceItem,
  type UpsertPlaceReviewResponse,
  PlacesService,
} from './places.service.js';

@ApiTags('Places')
@Controller('places')
export class PlacesController {
  constructor(
    @Inject(PlacesService) private readonly placesService: PlacesService,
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
  async getMyPlaces(
    @Query('userId') userId?: string,
  ): Promise<PublicPlaceItem[]> {
    return this.placesService.findMyPlaces(userId);
  }

  @Get('admin/list')
  async getAdminPlaces(
    @Query('status') status?: string,
    @Query('partnershipStatus') partnershipStatus?: string,
  ): Promise<PlaceItem[]> {
    return this.placesService.findAdminPlaces(status, partnershipStatus);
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
  async applyPartnership(
    @Param('id') id: string,
    @Body() body: any,
  ): Promise<PublicPlaceItem | PlaceItem | null> {
    return this.placesService.applyPartnership(id, body);
  }

  @Put(':id/partnership-status')
  async updatePartnershipStatus(
    @Param('id') id: string,
    @Body() body: { partnershipStatus: string; isPartner?: boolean },
  ): Promise<any> {
    return this.placesService.updatePartnershipStatus(
      id,
      body.partnershipStatus,
      body.isPartner,
    );
  }

  @Put(':id/status')
  async updatePlaceStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ): Promise<PublicPlaceItem | PlaceItem | null> {
    return this.placesService.updateStatus(id, status);
  }

  @Delete(':id/partnership')
  async deletePartnership(
    @Param('id') id: string,
    @Query('userId') userId?: string,
  ): Promise<any> {
    return this.placesService.deletePartnership(id, userId);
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
  async getPlaceReservations(@Param('id') id: string): Promise<any[]> {
    return this.placesService.findPlaceReservations(id);
  }

  @Post(':id/reservations')
  async createReservation(
    @Param('id') id: string,
    @Body() body: any,
  ): Promise<any> {
    return this.placesService.createReservation(id, body);
  }
}

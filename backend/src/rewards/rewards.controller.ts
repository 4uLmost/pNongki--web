import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateBadgeDto, UpdateBadgeDto } from './dto/admin-badge.dto.js';
import { CreateRewardDto, UpdateRewardDto } from './dto/admin-reward.dto.js';
import { ClaimRewardDto } from './dto/claim-reward.dto.js';
import { CompleteRewardClaimDto } from './dto/complete-reward-claim.dto.js';
import {
  type AdminClaimItem,
  type AdminRewardItem,
  type BadgeItem,
  type ClaimRewardResult,
  type ClaimTicket,
  type RewardItem,
  RewardsService,
} from './rewards.service.js';

@ApiTags('Rewards')
@Controller('rewards')
export class RewardsController {
  constructor(
    @Inject(RewardsService) private readonly rewardsService: RewardsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Daftar katalog reward aktif dari Prisma' })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'Filter tipe hadiah: voucher | merchandise | all',
  })
  @ApiOkResponse({ description: 'Katalog hadiah aktif terurut biaya poin' })
  async getRewards(@Query('type') type?: string): Promise<RewardItem[]> {
    return this.rewardsService.findAll(type);
  }

  @Get('badges')
  @ApiOperation({ summary: 'Daftar seluruh tingkatan Badge XP dari Prisma' })
  @ApiOkResponse({ description: 'Daftar tingkatan Badge terurut minXp' })
  async getBadges(): Promise<BadgeItem[]> {
    return this.rewardsService.findBadges();
  }

  @Get('my-claims')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Riwayat tiket klaim hadiah pengguna saat ini' })
  @ApiOkResponse({ description: 'Daftar tiket klaim milik pengguna terautentikasi' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async getMyClaims(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ClaimTicket[]> {
    return this.rewardsService.findMyClaims(user.sub);
  }

  @Post('claim')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Penukaran hadiah dengan transaksi Prisma atomik dan penerbitan notifikasi',
  })
  @ApiCreatedResponse({
    description: 'Penukaran berhasil, stok & saldo poin berkurang atomik',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiBadRequestResponse({
    description: 'ID hadiah tidak valid atau saldo poin tidak mencukupi',
  })
  @ApiConflictResponse({ description: 'Stok hadiah sudah habis' })
  @ApiNotFoundResponse({
    description: 'Hadiah tidak ditemukan atau sedang nonaktif',
  })
  async claimReward(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ClaimRewardDto,
  ): Promise<ClaimRewardResult> {
    return this.rewardsService.claimReward(user.sub, dto.rewardId);
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Daftar seluruh katalog reward (aktif & nonaktif) untuk Admin' })
  @ApiOkResponse({ description: 'Katalog lengkap reward beserta stok dan jumlah klaim' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  async getAdminRewards(): Promise<AdminRewardItem[]> {
    return this.rewardsService.findAllAdmin();
  }

  @Post('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tambah katalog reward baru oleh Admin' })
  @ApiCreatedResponse({ description: 'Reward berhasil dibuat' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiBadRequestResponse({ description: 'Data reward atau URL gambar R2 tidak valid' })
  async createAdminReward(@Body() dto: CreateRewardDto): Promise<AdminRewardItem> {
    return this.rewardsService.createReward(dto);
  }

  @Patch('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perbarui katalog reward oleh Admin' })
  @ApiOkResponse({ description: 'Reward berhasil diperbarui' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Reward tidak ditemukan' })
  async updateAdminReward(
    @Param('id') id: string,
    @Body() dto: UpdateRewardDto,
  ): Promise<AdminRewardItem> {
    return this.rewardsService.updateReward(id, dto);
  }

  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hapus reward dari katalog oleh Admin' })
  @ApiOkResponse({ description: 'Reward berhasil dihapus' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Reward tidak ditemukan' })
  async deleteAdminReward(
    @Param('id') id: string,
  ): Promise<{ deleted: boolean; id: string }> {
    return this.rewardsService.deleteReward(id);
  }

  @Get('admin/claims')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Daftar antrean klaim reward/merchandise untuk validasi Admin' })
  @ApiOkResponse({ description: 'Daftar klaim hadiah terurut terbaru' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  async getAdminClaims(
    @Query('status') status?: string,
    @Query('search') search?: string,
  ): Promise<AdminClaimItem[]> {
    return this.rewardsService.findAdminClaims(status, search);
  }

  @Patch('admin/claims/:claimId/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Validasi kode klaim unik dan tandai klaim merchandise COMPLETED' })
  @ApiOkResponse({ description: 'Status tiket klaim diperbarui permanen' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiBadRequestResponse({ description: 'Kode klaim tidak cocok' })
  @ApiNotFoundResponse({ description: 'Tiket klaim tidak ditemukan' })
  async completeAdminClaim(
    @Param('claimId') claimId: string,
    @Body() dto: CompleteRewardClaimDto,
  ): Promise<AdminClaimItem> {
    return this.rewardsService.completeAdminClaim(claimId, dto);
  }

  @Post('admin/badges')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tambah tingkatan Badge XP baru dan sinkronkan ke pengguna' })
  @ApiCreatedResponse({ description: 'Badge XP berhasil ditambahkan' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiBadRequestResponse({ description: 'Data badge atau rentang XP tidak valid' })
  async createAdminBadge(@Body() dto: CreateBadgeDto): Promise<BadgeItem> {
    return this.rewardsService.createBadge(dto);
  }

  @Patch('admin/badges/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perbarui tingkatan Badge XP dan sinkronkan ke pengguna' })
  @ApiOkResponse({ description: 'Badge XP berhasil diperbarui' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Badge XP tidak ditemukan' })
  async updateAdminBadge(
    @Param('id') id: string,
    @Body() dto: UpdateBadgeDto,
  ): Promise<BadgeItem> {
    return this.rewardsService.updateBadge(id, dto);
  }

  @Delete('admin/badges/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hapus tingkatan Badge XP dan sinkronkan ulang pengguna' })
  @ApiOkResponse({ description: 'Badge XP berhasil dihapus' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  @ApiNotFoundResponse({ description: 'Badge XP tidak ditemukan' })
  async deleteAdminBadge(
    @Param('id') id: string,
  ): Promise<{ deleted: boolean; id: string }> {
    return this.rewardsService.deleteBadge(id);
  }
}

import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ClaimRewardDto } from './dto/claim-reward.dto.js';
import {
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
}

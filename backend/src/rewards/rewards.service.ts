import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClaimStatus, Prisma, RewardType } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { GamificationService } from '../gamification/gamification.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateBadgeDto, UpdateBadgeDto } from './dto/admin-badge.dto.js';
import type { CreateRewardDto, UpdateRewardDto } from './dto/admin-reward.dto.js';
import type { CompleteRewardClaimDto } from './dto/complete-reward-claim.dto.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface RewardItem {
  id: string;
  title: string;
  type: 'voucher' | 'merchandise';
  rewardType: RewardType;
  pointCost: number;
  stock: number;
  merchant: string;
  imageUrl: string;
  description: string | null;
  isActive: boolean;
}

export interface AdminRewardItem extends RewardItem {
  voucherCode: string | null;
  claimsCount: number;
  createdAt: string;
}

export interface AdminClaimItem extends ClaimTicket {
  userId: string;
  userName: string;
  userEmail: string;
  userCampus: string;
  updatedAt: string;
}

export interface BadgeItem {
  id: string;
  name: string;
  tierName: string;
  minXp: number;
  maxXp: number;
  icon: string;
  badgeColor: string;
  description: string | null;
  perks: string[];
}

export interface ClaimTicket {
  id: string;
  rewardId: string;
  claimCode: string;
  title: string;
  merchant: string;
  imageUrl: string;
  type: 'voucher' | 'merchandise';
  rewardType: RewardType;
  pointCost: number;
  status: 'menunggu_pengambilan' | 'completed' | 'expired';
  statusCode: ClaimStatus;
  voucherCode: string | null;
  claimedAt: string;
  createdAt: string;
}

export interface ClaimNotificationPayload {
  id: string;
  title: string;
  message: string;
  type: string;
  targetUrl: string | null;
  createdAt: string;
}

export interface ClaimRewardResult {
  ticket: ClaimTicket;
  remainingPoints: number;
  remainingStock: number;
  notification: ClaimNotificationPayload;
}

function generateClaimCode(rewardType: RewardType): string {
  const prefix = rewardType === RewardType.MERCHANDISE ? 'MCH' : 'VCR';
  return `${prefix}-${randomBytes(4).toString('hex').toUpperCase()}`;
}

function formatClaimDate(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

@Injectable()
export class RewardsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(GamificationService)
    private readonly gamificationService: GamificationService,
  ) {}

  async findAll(type?: string): Promise<RewardItem[]> {
    let rewardTypeFilter: RewardType | undefined;
    const normalizedType = String(type || '').trim().toUpperCase();
    if (normalizedType && normalizedType !== 'ALL') {
      if (
        normalizedType === RewardType.VOUCHER ||
        normalizedType === RewardType.MERCHANDISE
      ) {
        rewardTypeFilter = normalizedType as RewardType;
      } else {
        throw new BadRequestException(
          'Tipe hadiah tidak valid. Gunakan voucher atau merchandise.',
        );
      }
    }

    const rewards = await this.prisma.reward.findMany({
      where: {
        isActive: true,
        ...(rewardTypeFilter ? { rewardType: rewardTypeFilter } : {}),
      },
      orderBy: [{ pointCost: 'asc' }, { createdAt: 'desc' }],
    });

    return rewards.map((r) => ({
      id: r.id,
      title: r.title,
      type:
        r.rewardType === RewardType.MERCHANDISE ? 'merchandise' : 'voucher',
      rewardType: r.rewardType,
      pointCost: r.pointCost,
      stock: r.stock,
      merchant: r.merchant,
      imageUrl: r.imageUrl,
      description: r.description ?? null,
      isActive: r.isActive,
    }));
  }

  private mapAdminReward(
    r: Prisma.RewardGetPayload<{ include: { _count: { select: { claims: true } } } }>,
  ): AdminRewardItem {
    const createdAt =
      r.createdAt instanceof Date ? r.createdAt : new Date(r.createdAt);
    return {
      id: r.id,
      title: r.title,
      type:
        r.rewardType === RewardType.MERCHANDISE ? 'merchandise' : 'voucher',
      rewardType: r.rewardType,
      pointCost: r.pointCost,
      stock: r.stock,
      voucherCode: r.voucherCode ?? null,
      merchant: r.merchant,
      imageUrl: r.imageUrl,
      description: r.description ?? null,
      isActive: r.isActive,
      claimsCount: r._count?.claims ?? 0,
      createdAt: createdAt.toISOString(),
    };
  }

  async findAllAdmin(): Promise<AdminRewardItem[]> {
    const rewards = await this.prisma.reward.findMany({
      include: { _count: { select: { claims: true } } },
      orderBy: [{ createdAt: 'desc' }, { pointCost: 'asc' }],
    });
    return rewards.map((r) => this.mapAdminReward(r));
  }

  async createReward(dto: CreateRewardDto): Promise<AdminRewardItem> {
    const created = await this.prisma.reward.create({
      data: {
        title: dto.title,
        rewardType: dto.rewardType,
        pointCost: dto.pointCost,
        stock: dto.stock,
        voucherCode: dto.voucherCode ?? null,
        merchant: dto.merchant,
        imageUrl: dto.imageUrl,
        description: dto.description ?? null,
        isActive: dto.isActive ?? true,
      },
      include: { _count: { select: { claims: true } } },
    });
    return this.mapAdminReward(created);
  }

  async updateReward(id: string, dto: UpdateRewardDto): Promise<AdminRewardItem> {
    if (!UUID_REGEX.test(String(id || '').trim())) {
      throw new NotFoundException('Reward tidak ditemukan.');
    }
    const existing = await this.prisma.reward.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Reward tidak ditemukan.');
    }

    const updated = await this.prisma.reward.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.rewardType !== undefined ? { rewardType: dto.rewardType } : {}),
        ...(dto.pointCost !== undefined ? { pointCost: dto.pointCost } : {}),
        ...(dto.stock !== undefined ? { stock: dto.stock } : {}),
        ...(dto.voucherCode !== undefined ? { voucherCode: dto.voucherCode } : {}),
        ...(dto.merchant !== undefined ? { merchant: dto.merchant } : {}),
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { _count: { select: { claims: true } } },
    });

    return this.mapAdminReward(updated);
  }

  async deleteReward(id: string): Promise<{ deleted: boolean; id: string }> {
    if (!UUID_REGEX.test(String(id || '').trim())) {
      throw new NotFoundException('Reward tidak ditemukan.');
    }
    const existing = await this.prisma.reward.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Reward tidak ditemukan.');
    }
    await this.prisma.reward.delete({ where: { id } });
    return { deleted: true, id };
  }

  private mapAdminClaim(
    c: Prisma.RewardClaimGetPayload<{
      include: {
        reward: true;
        user: { select: { id: true; fullName: true; email: true; campus: true } };
      };
    }>,
  ): AdminClaimItem {
    const rewardType = c.reward?.rewardType ?? RewardType.VOUCHER;
    const createdAt =
      c.createdAt instanceof Date ? c.createdAt : new Date(c.createdAt);
    const updatedAt =
      c.updatedAt instanceof Date ? c.updatedAt : new Date(c.updatedAt || createdAt);

    return {
      id: c.id,
      rewardId: c.rewardId,
      claimCode: c.claimCode,
      title: c.reward?.title ?? 'Hadiah pNongki!',
      merchant: c.reward?.merchant ?? 'Official pNongki!',
      imageUrl: c.reward?.imageUrl ?? '',
      type: rewardType === RewardType.MERCHANDISE ? 'merchandise' : 'voucher',
      rewardType,
      pointCost: c.reward?.pointCost ?? 0,
      status: c.status.toLowerCase() as ClaimTicket['status'],
      statusCode: c.status,
      voucherCode: c.reward?.voucherCode ?? null,
      claimedAt: formatClaimDate(createdAt),
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
      userId: c.userId,
      userName: c.user?.fullName ?? 'Pengguna',
      userEmail: c.user?.email ?? '-',
      userCampus: c.user?.campus ?? '-',
    };
  }

  async findAdminClaims(
    status?: string,
    search?: string,
  ): Promise<AdminClaimItem[]> {
    let statusFilter: ClaimStatus | undefined;
    const normalizedStatus = String(status || '').trim().toUpperCase();
    if (normalizedStatus && normalizedStatus !== 'ALL') {
      if (
        normalizedStatus === ClaimStatus.MENUNGGU_PENGAMBILAN ||
        normalizedStatus === ClaimStatus.COMPLETED ||
        normalizedStatus === ClaimStatus.EXPIRED
      ) {
        statusFilter = normalizedStatus as ClaimStatus;
      } else {
        throw new BadRequestException('Filter status klaim tidak valid.');
      }
    }

    const cleanSearch = String(search || '').trim();
    const claims = await this.prisma.rewardClaim.findMany({
      where: {
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(cleanSearch
          ? {
              OR: [
                { claimCode: { contains: cleanSearch, mode: 'insensitive' } },
                { user: { fullName: { contains: cleanSearch, mode: 'insensitive' } } },
                { user: { email: { contains: cleanSearch, mode: 'insensitive' } } },
                { reward: { title: { contains: cleanSearch, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        reward: true,
        user: { select: { id: true, fullName: true, email: true, campus: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return claims.map((c) => this.mapAdminClaim(c));
  }

  async completeAdminClaim(
    claimId: string,
    dto: CompleteRewardClaimDto = {},
  ): Promise<AdminClaimItem> {
    if (!UUID_REGEX.test(String(claimId || '').trim())) {
      throw new NotFoundException('Tiket klaim tidak ditemukan.');
    }

    const nextStatus = dto.status ?? ClaimStatus.COMPLETED;

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.rewardClaim.findUnique({
        where: { id: claimId },
        include: {
          reward: true,
          user: { select: { id: true, fullName: true, email: true, campus: true } },
        },
      });

      if (!existing) {
        throw new NotFoundException('Tiket klaim tidak ditemukan.');
      }

      if (
        dto.claimCode &&
        existing.claimCode.toUpperCase() !== dto.claimCode.trim().toUpperCase()
      ) {
        throw new BadRequestException(
          'Kode klaim tidak cocok dengan tiket yang dipilih.',
        );
      }

      const updated = await tx.rewardClaim.update({
        where: { id: claimId },
        data: { status: nextStatus },
        include: {
          reward: true,
          user: { select: { id: true, fullName: true, email: true, campus: true } },
        },
      });

      if (nextStatus === ClaimStatus.COMPLETED && existing.status !== ClaimStatus.COMPLETED) {
        await tx.notification.create({
          data: {
            userId: existing.userId,
            title: 'Pengambilan Merchandise Selesai',
            message: `Tiket klaim ${existing.claimCode} (${existing.reward?.title || 'Hadiah'}) telah divalidasi oleh Admin dan berstatus selesai.`,
            type: 'reward_claim',
            isRead: false,
            targetUrl: '#profile',
          },
        });
      }

      return this.mapAdminClaim(updated);
    });
  }

  private mapBadgeItem(b: {
    id: string;
    name: string;
    tierName: string;
    minXp: number;
    maxXp: number;
    icon: string;
    badgeColor: string;
    description: string | null;
    perks: Prisma.JsonValue;
  }): BadgeItem {
    return {
      id: b.id,
      name: b.name,
      tierName: b.tierName,
      minXp: b.minXp,
      maxXp: b.maxXp,
      icon: b.icon,
      badgeColor: b.badgeColor,
      description: b.description ?? null,
      perks: Array.isArray(b.perks)
        ? b.perks.map((item) => String(item))
        : [],
    };
  }

  private async syncAllUserBadgesInTx(tx: Prisma.TransactionClient) {
    const badges = await tx.badge.findMany({
      orderBy: { minXp: 'asc' },
      select: { id: true, minXp: true },
    });

    if (badges.length === 0) {
      await tx.user.updateMany({ data: { badgeId: null } });
      return;
    }

    if (badges[0].minXp > 0) {
      await tx.user.updateMany({
        where: { xpPoints: { lt: badges[0].minXp } },
        data: { badgeId: null },
      });
    }

    for (let idx = 0; idx < badges.length; idx += 1) {
      const current = badges[idx];
      const next = badges[idx + 1];
      await tx.user.updateMany({
        where: {
          xpPoints: {
            gte: current.minXp,
            ...(next ? { lt: next.minXp } : {}),
          },
        },
        data: { badgeId: current.id },
      });
    }
  }

  async createBadge(dto: CreateBadgeDto): Promise<BadgeItem> {
    if (dto.maxXp < dto.minXp) {
      throw new BadRequestException(
        'Maksimal XP tidak boleh lebih kecil dari minimal XP.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const duplicate = await tx.badge.findFirst({
        where: { name: { equals: dto.name, mode: 'insensitive' } },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException('Nama tingkatan badge sudah digunakan.');
      }

      const created = await tx.badge.create({
        data: {
          name: dto.name,
          tierName: dto.tierName,
          minXp: dto.minXp,
          maxXp: dto.maxXp,
          icon: dto.icon,
          badgeColor: dto.badgeColor,
          description: dto.description ?? null,
          perks: (dto.perks ?? []) as Prisma.InputJsonValue,
        },
      });

      await this.syncAllUserBadgesInTx(tx);
      return this.mapBadgeItem(created);
    });
  }

  async updateBadge(id: string, dto: UpdateBadgeDto): Promise<BadgeItem> {
    if (!UUID_REGEX.test(String(id || '').trim())) {
      throw new NotFoundException('Badge XP tidak ditemukan.');
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.badge.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException('Badge XP tidak ditemukan.');
      }

      const nextMinXp = dto.minXp ?? existing.minXp;
      const nextMaxXp = dto.maxXp ?? existing.maxXp;
      if (nextMaxXp < nextMinXp) {
        throw new BadRequestException(
          'Maksimal XP tidak boleh lebih kecil dari minimal XP.',
        );
      }

      if (dto.name && dto.name.toLowerCase() !== existing.name.toLowerCase()) {
        const duplicate = await tx.badge.findFirst({
          where: {
            id: { not: id },
            name: { equals: dto.name, mode: 'insensitive' },
          },
          select: { id: true },
        });
        if (duplicate) {
          throw new ConflictException('Nama tingkatan badge sudah digunakan.');
        }
      }

      const updated = await tx.badge.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.tierName !== undefined ? { tierName: dto.tierName } : {}),
          ...(dto.minXp !== undefined ? { minXp: dto.minXp } : {}),
          ...(dto.maxXp !== undefined ? { maxXp: dto.maxXp } : {}),
          ...(dto.icon !== undefined ? { icon: dto.icon } : {}),
          ...(dto.badgeColor !== undefined ? { badgeColor: dto.badgeColor } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.perks !== undefined
            ? { perks: dto.perks as Prisma.InputJsonValue }
            : {}),
        },
      });

      await this.syncAllUserBadgesInTx(tx);
      return this.mapBadgeItem(updated);
    });
  }

  async deleteBadge(id: string): Promise<{ deleted: boolean; id: string }> {
    if (!UUID_REGEX.test(String(id || '').trim())) {
      throw new NotFoundException('Badge XP tidak ditemukan.');
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.badge.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) {
        throw new NotFoundException('Badge XP tidak ditemukan.');
      }

      await tx.badge.delete({ where: { id } });
      await this.syncAllUserBadgesInTx(tx);
      return { deleted: true, id };
    });
  }

  async findBadges(): Promise<BadgeItem[]> {
    const badges = await this.prisma.badge.findMany({
      orderBy: { minXp: 'asc' },
    });

    return badges.map((b) => ({
      id: b.id,
      name: b.name,
      tierName: b.tierName,
      minXp: b.minXp,
      maxXp: b.maxXp,
      icon: b.icon,
      badgeColor: b.badgeColor,
      description: b.description ?? null,
      perks: Array.isArray(b.perks)
        ? b.perks.map((item) => String(item))
        : [],
    }));
  }

  async findMyClaims(userId: string): Promise<ClaimTicket[]> {
    const claims = await this.prisma.rewardClaim.findMany({
      where: { userId },
      include: { reward: true },
      orderBy: { createdAt: 'desc' },
    });

    return claims.map((c) => {
      const rewardType = c.reward?.rewardType ?? RewardType.VOUCHER;
      const createdAt =
        c.createdAt instanceof Date ? c.createdAt : new Date(c.createdAt);

      return {
        id: c.id,
        rewardId: c.rewardId,
        claimCode: c.claimCode,
        title: c.reward?.title ?? 'Voucer Hadiah',
        merchant: c.reward?.merchant ?? 'Official pNongki!',
        imageUrl: c.reward?.imageUrl ?? '',
        type: rewardType === RewardType.MERCHANDISE ? 'merchandise' : 'voucher',
        rewardType,
        pointCost: c.reward?.pointCost ?? 0,
        status: c.status.toLowerCase() as ClaimTicket['status'],
        statusCode: c.status,
        voucherCode: c.reward?.voucherCode ?? null,
        claimedAt: formatClaimDate(createdAt),
        createdAt: createdAt.toISOString(),
      };
    });
  }

  async claimReward(
    userId: string,
    rewardId: string,
  ): Promise<ClaimRewardResult> {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const reward = await tx.reward.findUnique({
            where: { id: rewardId },
            select: {
              id: true,
              title: true,
              rewardType: true,
              pointCost: true,
              voucherCode: true,
              merchant: true,
              imageUrl: true,
              isActive: true,
            },
          });

          if (!reward || !reward.isActive) {
            throw new NotFoundException(
              'Hadiah tidak ditemukan atau sedang nonaktif.',
            );
          }

          const claimCode = generateClaimCode(reward.rewardType);
          const ticketStatus =
            reward.rewardType === RewardType.VOUCHER
              ? ClaimStatus.COMPLETED
              : ClaimStatus.MENUNGGU_PENGAMBILAN;

          const { claim, remainingPoints } =
            await this.gamificationService.claimRewardAtomic(
              tx,
              userId,
              rewardId,
              claimCode,
              ticketStatus,
            );

          const [createdNotification, updatedReward] = await Promise.all([
            tx.notification.create({
              data: {
                userId,
                title: 'Penukaran Hadiah Berhasil',
                message: `Hadiah "${reward.title}" berhasil ditukar dengan kode klaim ${claimCode}.`,
                type: 'reward_claim',
                isRead: false,
                targetUrl: '#profile',
              },
            }),
            tx.reward.findUnique({
              where: { id: rewardId },
              select: { stock: true },
            }),
          ]);

          const createdAt =
            claim.createdAt instanceof Date
              ? claim.createdAt
              : new Date(claim.createdAt);
          const notifCreatedAt =
            createdNotification.createdAt instanceof Date
              ? createdNotification.createdAt
              : new Date(createdNotification.createdAt);

          return {
            ticket: {
              id: claim.id,
              rewardId: reward.id,
              claimCode: claim.claimCode,
              title: reward.title,
              merchant: reward.merchant,
              imageUrl: reward.imageUrl,
              type:
                reward.rewardType === RewardType.MERCHANDISE
                  ? 'merchandise'
                  : 'voucher',
              rewardType: reward.rewardType,
              pointCost: reward.pointCost,
              status: ticketStatus.toLowerCase() as ClaimTicket['status'],
              statusCode: ticketStatus,
              voucherCode: reward.voucherCode ?? null,
              claimedAt: formatClaimDate(createdAt),
              createdAt: createdAt.toISOString(),
            },
            remainingPoints,
            remainingStock: updatedReward?.stock ?? 0,
            notification: {
              id: createdNotification.id,
              title: createdNotification.title,
              message: createdNotification.message,
              type: createdNotification.type,
              targetUrl: createdNotification.targetUrl,
              createdAt: notifCreatedAt.toISOString(),
            },
          };
        });
      } catch (err: unknown) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002' &&
          attempt === 0
        ) {
          continue;
        }
        throw err;
      }
    }

    throw new BadRequestException('Gagal memproses penukaran hadiah.');
  }
}

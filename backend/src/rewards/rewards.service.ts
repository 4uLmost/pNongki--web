import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClaimStatus, Prisma, RewardType } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { GamificationService } from '../gamification/gamification.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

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

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClaimStatus, Prisma } from '@prisma/client';

export const XP_REWARDS = {
  ADD_PLACE: 50,
  REVIEW: 20,
  POST: 10,
  HANGOUT_POST: 15,
} as const;

@Injectable()
export class GamificationService {
  async awardContribution(
    tx: Prisma.TransactionClient,
    userId: string,
    xp: number,
    points: number = xp,
  ): Promise<{ xpPoints: number; pointsBalance: number; badgeId: string | null }> {
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        xpPoints: { increment: xp },
        pointsBalance: { increment: points },
      },
      select: {
        xpPoints: true,
        pointsBalance: true,
        badgeId: true,
      },
    });

    const eligibleBadge = await tx.badge.findFirst({
      where: { minXp: { lte: updatedUser.xpPoints } },
      orderBy: { minXp: 'desc' },
      select: { id: true },
    });

    let resolvedBadgeId = updatedUser.badgeId;
    if (eligibleBadge && eligibleBadge.id !== updatedUser.badgeId) {
      await tx.user.update({
        where: { id: userId },
        data: { badgeId: eligibleBadge.id },
      });
      resolvedBadgeId = eligibleBadge.id;
    }

    return {
      xpPoints: updatedUser.xpPoints,
      pointsBalance: updatedUser.pointsBalance,
      badgeId: resolvedBadgeId,
    };
  }

  async recalculatePlaceRating(
    tx: Prisma.TransactionClient,
    placeId: string,
  ): Promise<{ rating: number; reviewCount: number }> {
    const aggregate = await tx.rating.aggregate({
      where: { placeId },
      _avg: { score: true },
      _count: { score: true },
    });

    const rating = Math.round((aggregate._avg.score ?? 0) * 100) / 100;
    const reviewCount = aggregate._count.score;

    await tx.place.update({
      where: { id: placeId },
      data: { rating, reviewCount },
    });

    return { rating, reviewCount };
  }

  async claimRewardAtomic(
    tx: Prisma.TransactionClient,
    userId: string,
    rewardId: string,
    claimCode: string,
    status: ClaimStatus = ClaimStatus.MENUNGGU_PENGAMBILAN,
  ) {
    const reward = await tx.reward.findUnique({
      where: { id: rewardId },
      select: { id: true, pointCost: true, isActive: true },
    });

    if (!reward || !reward.isActive) {
      throw new NotFoundException('Hadiah tidak ditemukan atau sedang nonaktif.');
    }

    const stockUpdated = await tx.reward.updateMany({
      where: { id: rewardId, isActive: true, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });

    if (stockUpdated.count === 0) {
      throw new ConflictException('Stok hadiah sudah habis.');
    }

    const balanceUpdated = await tx.user.updateMany({
      where: { id: userId, pointsBalance: { gte: reward.pointCost } },
      data: { pointsBalance: { decrement: reward.pointCost } },
    });

    if (balanceUpdated.count === 0) {
      throw new BadRequestException('Saldo poin tidak mencukupi.');
    }

    const claim = await tx.rewardClaim.create({
      data: {
        userId,
        rewardId,
        claimCode,
        status,
      },
    });

    const updatedUser = await tx.user.findUnique({
      where: { id: userId },
      select: { pointsBalance: true },
    });

    return {
      claim,
      remainingPoints: updatedUser?.pointsBalance ?? 0,
    };
  }
}

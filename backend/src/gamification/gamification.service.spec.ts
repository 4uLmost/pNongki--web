import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ClaimStatus, Prisma } from '@prisma/client';
import { GamificationService, XP_REWARDS } from './gamification.service.js';

describe('GamificationService', () => {
  const service = new GamificationService();

  it('awards XP/points and upgrades user badge when threshold is crossed', async () => {
    const tx = {
      user: {
        update: vi
          .fn()
          .mockResolvedValueOnce({
            xpPoints: 160,
            pointsBalance: 160,
            badgeId: 'badge-1',
          })
          .mockResolvedValueOnce({}),
      },
      badge: {
        findFirst: vi.fn().mockResolvedValue({ id: 'badge-2' }),
      },
    } as unknown as Prisma.TransactionClient;

    const result = await service.awardContribution(
      tx,
      'user-1',
      XP_REWARDS.ADD_PLACE,
    );

    expect(result).toEqual({
      xpPoints: 160,
      pointsBalance: 160,
      badgeId: 'badge-2',
    });
    expect(tx.user.update).toHaveBeenCalledTimes(2);
  });

  it('recalculates rounded place rating and review count', async () => {
    const tx = {
      rating: {
        aggregate: vi.fn().mockResolvedValue({
          _avg: { score: 4.6666 },
          _count: { score: 3 },
        }),
      },
      place: {
        update: vi.fn().mockResolvedValue({}),
      },
    } as unknown as Prisma.TransactionClient;

    const result = await service.recalculatePlaceRating(tx, 'place-1');

    expect(result).toEqual({ rating: 4.67, reviewCount: 3 });
    expect(tx.place.update).toHaveBeenCalledWith({
      where: { id: 'place-1' },
      data: { rating: 4.67, reviewCount: 3 },
    });
  });

  it('claims reward atomically when stock and points suffice', async () => {
    const createdClaim = {
      id: 'claim-1',
      claimCode: 'CLM-1001',
      status: ClaimStatus.MENUNGGU_PENGAMBILAN,
    };

    const tx = {
      reward: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'rew-1', pointCost: 150, isActive: true }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      user: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUnique: vi.fn().mockResolvedValue({ pointsBalance: 100 }),
      },
      rewardClaim: {
        create: vi.fn().mockResolvedValue(createdClaim),
      },
    } as unknown as Prisma.TransactionClient;

    const result = await service.claimRewardAtomic(
      tx,
      'user-1',
      'rew-1',
      'CLM-1001',
    );

    expect(result).toEqual({
      claim: createdClaim,
      remainingPoints: 100,
    });
  });

  it('rejects claim when reward is inactive, out of stock, or points insufficient', async () => {
    const inactiveTx = {
      reward: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as Prisma.TransactionClient;

    await expect(
      service.claimRewardAtomic(inactiveTx, 'user-1', 'rew-1', 'CLM-1'),
    ).rejects.toThrow(NotFoundException);

    const noStockTx = {
      reward: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'rew-1', pointCost: 100, isActive: true }),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    } as unknown as Prisma.TransactionClient;

    await expect(
      service.claimRewardAtomic(noStockTx, 'user-1', 'rew-1', 'CLM-2'),
    ).rejects.toThrow(ConflictException);

    const lowPointsTx = {
      reward: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'rew-1', pointCost: 300, isActive: true }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      user: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    } as unknown as Prisma.TransactionClient;

    await expect(
      service.claimRewardAtomic(lowPointsTx, 'user-1', 'rew-1', 'CLM-3'),
    ).rejects.toThrow(BadRequestException);
  });
});

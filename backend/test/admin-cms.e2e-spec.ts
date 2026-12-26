import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  ClaimStatus,
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
  PostType,
  PromotionStatus,
  RewardType,
  UserRole,
} from '@prisma/client';
import { hash } from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { resolveJwtSecret } from '../src/auth/auth.types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

function createStatefulAdminCmsPrisma(defaultPasswordHash: string) {
  const adminId = '95000000-0000-0000-0000-000000000001';
  const ownerId = '95000000-0000-0000-0000-000000000002';
  const mahasiswaId = '95000000-0000-0000-0000-000000000003';

  const placeId = '96000000-0000-0000-0000-000000000001';
  const badgeBasicId = '97000000-0000-0000-0000-000000000001';
  const badgeMidId = '97000000-0000-0000-0000-000000000002';
  const rewardId = '98000000-0000-0000-0000-000000000001';
  const claimId = '99000000-0000-0000-0000-000000000001';
  const postId = '9a000000-0000-0000-0000-000000000001';
  const reviewId = '9b000000-0000-0000-0000-000000000001';
  const pendingPromoId = '9c000000-0000-0000-0000-000000000001';
  const expiredPromoId = '9c000000-0000-0000-0000-000000000002';

  const now = new Date();
  const yesterday = new Date(Date.now() - 2 * 86400000);
  const nextWeek = new Date(Date.now() + 7 * 86400000);

  const badges: Array<Record<string, any>> = [
    {
      id: badgeBasicId,
      name: 'Warga Baru',
      tierName: 'Silver Card',
      minXp: 0,
      maxXp: 199,
      icon: 'eco',
      badgeColor: '#94A3B8',
      description: 'Pemula komunitas',
      perks: ['Akses direktori'],
      createdAt: now,
    },
    {
      id: badgeMidId,
      name: 'Hobi Nugas',
      tierName: 'Sapphire Card',
      minXp: 200,
      maxXp: 999,
      icon: 'laptop_chromebook',
      badgeColor: '#38BDF8',
      description: 'Penjelajah aktif',
      perks: ['Lencana biru'],
      createdAt: now,
    },
  ];

  const users: Array<Record<string, any>> = [
    {
      id: adminId,
      email: 'admin@admin.pnongki',
      passwordHash: defaultPasswordHash,
      refreshTokenHash: null,
      fullName: 'Admin Kurator',
      role: UserRole.ADMIN,
      isActive: true,
      avatarUrl: null,
      phoneNumber: '081100000001',
      campus: 'pNongki Core',
      xpPoints: 500,
      pointsBalance: 500,
      pointsExpiry: null,
      badgeId: badgeMidId,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: ownerId,
      email: 'owner@pnongki.id',
      passwordHash: defaultPasswordHash,
      refreshTokenHash: null,
      fullName: 'Owner Koffie Dago',
      role: UserRole.OWNER,
      isActive: true,
      avatarUrl: null,
      phoneNumber: '081200000002',
      campus: 'Mitra Bandung',
      xpPoints: 300,
      pointsBalance: 100,
      pointsExpiry: null,
      badgeId: badgeMidId,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: mahasiswaId,
      email: 'sinta@pnongki.id',
      passwordHash: defaultPasswordHash,
      refreshTokenHash: null,
      fullName: 'Sinta Mahasiswa',
      role: UserRole.MAHASISWA,
      isActive: true,
      avatarUrl: null,
      phoneNumber: '081300000003',
      campus: 'Institut Teknologi Bandung',
      xpPoints: 240,
      pointsBalance: 400,
      pointsExpiry: null,
      badgeId: badgeMidId,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const places: Array<Record<string, any>> = [
    {
      id: placeId,
      slug: 'koffie-dago-test',
      name: 'Koffie & Co. Dago',
      category: PlaceCategory.NUGAS,
      address: 'Jl. Dago No. 15, Bandung',
      city: 'Bandung',
      latitude: -6.89,
      longitude: 107.61,
      coverImageUrl: 'https://cdn.pnongki.id/places/koffie.webp',
      rating: 5,
      reviewCount: 1,
      priceRange: 'Rp 20.000 - Rp 45.000',
      openStatus: 'Buka 08:00 - 23:00',
      isPartner: true,
      partnershipStatus: PartnershipStatus.APPROVED,
      status: PlaceStatus.APPROVED,
      addedById: ownerId,
      ownerId,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const ratings: Array<Record<string, any>> = [
    {
      id: reviewId,
      placeId,
      userId: mahasiswaId,
      score: 5,
      reviewText: 'Komen spam promosi judi online melanggar aturan komunitas.',
      photoUrls: [],
      visitWith: 'Teman Kampus',
      facilityScore: 5,
      atmosphereScore: 5,
      valueScore: 5,
      serviceScore: 5,
      ownerReply: null,
      ownerRepliedAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const posts: Array<Record<string, any>> = [
    {
      id: postId,
      userId: mahasiswaId,
      placeId,
      postType: PostType.THREAD,
      content: 'Postingan spam berulang di Feeds komunitas',
      imageUrl: null,
      likesCount: 0,
      commentsCount: 0,
      hangoutTime: null,
      slotCapacity: null,
      isClosed: false,
      expiredAt: null,
      contactUrl: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const rewards: Array<Record<string, any>> = [
    {
      id: rewardId,
      title: 'Tumbler Stainless pNongki!',
      rewardType: RewardType.MERCHANDISE,
      pointCost: 300,
      stock: 5,
      voucherCode: null,
      merchant: 'Official pNongki!',
      imageUrl: 'https://cdn.pnongki.id/rewards/tumbler.webp',
      description: 'Tumbler komunitas edisi terbatas',
      isActive: true,
      createdAt: now,
    },
  ];

  const rewardClaims: Array<Record<string, any>> = [
    {
      id: claimId,
      userId: mahasiswaId,
      rewardId,
      claimCode: 'MCH-AA11BB22',
      status: ClaimStatus.MENUNGGU_PENGAMBILAN,
      qrToken: null,
      qrExpiresAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const promotions: Array<Record<string, any>> = [
    {
      id: pendingPromoId,
      placeId,
      ownerId,
      title: 'Diskon 30% Ngopi Akhir Pekan',
      subtitle: 'Tunjukkan KTM di kasir Koffie Dago',
      bannerUrl: 'https://cdn.pnongki.id/promotions/promo-weekend.webp',
      targetUrl: 'https://instagram.com/koffiedago',
      startDate: yesterday,
      endDate: nextWeek,
      status: PromotionStatus.PENDING,
      adminNotes: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: expiredPromoId,
      placeId,
      ownerId,
      title: 'Promo Bulan Lalu Sudah Berakhir',
      subtitle: 'Tidak boleh tampil di landing page',
      bannerUrl: 'https://cdn.pnongki.id/promotions/promo-old.webp',
      targetUrl: null,
      startDate: new Date(Date.now() - 14 * 86400000),
      endDate: new Date(Date.now() - 5 * 86400000),
      status: PromotionStatus.APPROVED,
      adminNotes: null,
      createdAt: yesterday,
      updatedAt: yesterday,
    },
  ];

  const notifications: Array<Record<string, any>> = [];

  const projectFields = (
    item: Record<string, any>,
    select?: Record<string, any>,
  ) => {
    if (!select) return { ...item };
    const out: Record<string, any> = {};
    for (const [key, val] of Object.entries(select)) {
      if (val === true) out[key] = item[key];
    }
    return out;
  };

  const getBadgeForUser = (u: Record<string, any>) =>
    u.badgeId ? badges.find((b) => b.id === u.badgeId) ?? null : null;

  const prismaMock: Record<string, any> = {
    user: {
      findUnique: async (args: any) => {
        const found = users.find((u) => {
          if (args.where?.id) return u.id === args.where.id;
          if (args.where?.email) return u.email === args.where.email;
          return false;
        });
        if (!found) return null;
        const copy = args.select ? projectFields(found, args.select) : { ...found };
        if (args.include?.badge) {
          const b = getBadgeForUser(found);
          copy.badge = b
            ? args.include.badge.select
              ? projectFields(b, args.include.badge.select)
              : { ...b }
            : null;
        }
        return copy;
      },
      updateMany: async (args: any) => {
        let count = 0;
        for (const u of users) {
          const w = args.where || {};
          let match = true;
          if (w.xpPoints) {
            if (w.xpPoints.lt !== undefined && !(u.xpPoints < w.xpPoints.lt)) {
              match = false;
            }
            if (w.xpPoints.gte !== undefined && !(u.xpPoints >= w.xpPoints.gte)) {
              match = false;
            }
          }
          if (match) {
            Object.assign(u, args.data, { updatedAt: new Date() });
            count += 1;
          }
        }
        return { count };
      },
    },
    badge: {
      findMany: async (args?: any) => {
        const sorted = [...badges].sort((a, b) => a.minXp - b.minXp);
        return sorted.map((b) => (args?.select ? projectFields(b, args.select) : { ...b }));
      },
      findUnique: async (args: any) => {
        const b = badges.find((item) => item.id === args.where?.id);
        if (!b) return null;
        return args.select ? projectFields(b, args.select) : { ...b };
      },
      findFirst: async (args: any) => {
        const w = args.where || {};
        let list = [...badges];
        if (w.id?.not) list = list.filter((b) => b.id !== w.id.not);
        if (w.name?.equals) {
          list = list.filter(
            (b) => b.name.toLowerCase() === String(w.name.equals).toLowerCase(),
          );
        }
        if (w.minXp?.lte !== undefined) {
          list = list.filter((b) => b.minXp <= w.minXp.lte);
        }
        if (args.orderBy?.minXp === 'desc') {
          list.sort((a, b) => b.minXp - a.minXp);
        } else if (args.orderBy?.minXp === 'asc') {
          list.sort((a, b) => a.minXp - b.minXp);
        }
        const first = list[0];
        if (!first) return null;
        return args.select ? projectFields(first, args.select) : { ...first };
      },
      create: async (args: any) => {
        const created = {
          id: randomUUID(),
          createdAt: new Date(),
          ...args.data,
        };
        badges.push(created);
        return { ...created };
      },
      update: async (args: any) => {
        const idx = badges.findIndex((b) => b.id === args.where?.id);
        if (idx === -1) throw new Error('Badge not found');
        badges[idx] = { ...badges[idx], ...args.data };
        return { ...badges[idx] };
      },
      delete: async (args: any) => {
        const idx = badges.findIndex((b) => b.id === args.where?.id);
        if (idx === -1) throw new Error('Badge not found');
        const [removed] = badges.splice(idx, 1);
        return removed;
      },
    },
    reward: {
      findMany: async (args?: any) => {
        let list = [...rewards];
        if (args?.where?.isActive !== undefined) {
          list = list.filter((r) => r.isActive === args.where.isActive);
        }
        return list.map((r) => ({
          ...r,
          ...(args?.include?._count
            ? {
                _count: {
                  claims: rewardClaims.filter((c) => c.rewardId === r.id).length,
                },
              }
            : {}),
        }));
      },
      findUnique: async (args: any) => {
        const found = rewards.find((r) => r.id === args.where?.id);
        if (!found) return null;
        return args.select ? projectFields(found, args.select) : { ...found };
      },
      create: async (args: any) => {
        const created = {
          id: randomUUID(),
          createdAt: new Date(),
          isActive: true,
          ...args.data,
        };
        rewards.push(created);
        return {
          ...created,
          ...(args.include?._count ? { _count: { claims: 0 } } : {}),
        };
      },
      update: async (args: any) => {
        const idx = rewards.findIndex((r) => r.id === args.where?.id);
        if (idx === -1) throw new Error('Reward not found');
        rewards[idx] = { ...rewards[idx], ...args.data };
        return {
          ...rewards[idx],
          ...(args.include?._count
            ? {
                _count: {
                  claims: rewardClaims.filter((c) => c.rewardId === rewards[idx].id).length,
                },
              }
            : {}),
        };
      },
      delete: async (args: any) => {
        const idx = rewards.findIndex((r) => r.id === args.where?.id);
        if (idx === -1) throw new Error('Reward not found');
        const [removed] = rewards.splice(idx, 1);
        return removed;
      },
    },
    rewardClaim: {
      findMany: async (args?: any) => {
        let list = [...rewardClaims];
        const w = args?.where || {};
        if (w.status) {
          list = list.filter((c) => c.status === w.status);
        }
        if (Array.isArray(w.OR)) {
          list = list.filter((c) => {
            const u = users.find((x) => x.id === c.userId);
            const r = rewards.find((x) => x.id === c.rewardId);
            return w.OR.some((clause: any) => {
              if (clause.claimCode?.contains) {
                return c.claimCode
                  .toLowerCase()
                  .includes(String(clause.claimCode.contains).toLowerCase());
              }
              if (clause.user?.fullName?.contains) {
                return (u?.fullName || '')
                  .toLowerCase()
                  .includes(String(clause.user.fullName.contains).toLowerCase());
              }
              if (clause.user?.email?.contains) {
                return (u?.email || '')
                  .toLowerCase()
                  .includes(String(clause.user.email.contains).toLowerCase());
              }
              if (clause.reward?.title?.contains) {
                return (r?.title || '')
                  .toLowerCase()
                  .includes(String(clause.reward.title.contains).toLowerCase());
              }
              return false;
            });
          });
        }
        return list.map((c) => ({
          ...c,
          reward: rewards.find((r) => r.id === c.rewardId) ?? null,
          user: (() => {
            const u = users.find((x) => x.id === c.userId);
            return u && args?.include?.user?.select
              ? projectFields(u, args.include.user.select)
              : u ?? null;
          })(),
        }));
      },
      findUnique: async (args: any) => {
        const found = rewardClaims.find((c) => c.id === args.where?.id);
        if (!found) return null;
        return {
          ...found,
          reward: rewards.find((r) => r.id === found.rewardId) ?? null,
          user: (() => {
            const u = users.find((x) => x.id === found.userId);
            return u && args?.include?.user?.select
              ? projectFields(u, args.include.user.select)
              : u ?? null;
          })(),
        };
      },
      update: async (args: any) => {
        const idx = rewardClaims.findIndex((c) => c.id === args.where?.id);
        if (idx === -1) throw new Error('Claim not found');
        rewardClaims[idx] = {
          ...rewardClaims[idx],
          ...args.data,
          updatedAt: new Date(),
        };
        const updated = rewardClaims[idx];
        return {
          ...updated,
          reward: rewards.find((r) => r.id === updated.rewardId) ?? null,
          user: (() => {
            const u = users.find((x) => x.id === updated.userId);
            return u && args?.include?.user?.select
              ? projectFields(u, args.include.user.select)
              : u ?? null;
          })(),
        };
      },
    },
    place: {
      findUnique: async (args: any) => {
        const found = places.find((p) => p.id === args.where?.id);
        if (!found) return null;
        return args.select ? projectFields(found, args.select) : { ...found };
      },
      update: async (args: any) => {
        const idx = places.findIndex((p) => p.id === args.where?.id);
        if (idx === -1) throw new Error('Place not found');
        places[idx] = { ...places[idx], ...args.data, updatedAt: new Date() };
        return { ...places[idx] };
      },
    },
    rating: {
      findMany: async (args?: any) => {
        let list = [...ratings];
        if (Array.isArray(args?.where?.OR)) {
          list = list.filter((r) => {
            const u = users.find((x) => x.id === r.userId);
            const p = places.find((x) => x.id === r.placeId);
            return args.where.OR.some((clause: any) => {
              if (clause.reviewText?.contains) {
                return r.reviewText
                  .toLowerCase()
                  .includes(String(clause.reviewText.contains).toLowerCase());
              }
              if (clause.user?.fullName?.contains) {
                return (u?.fullName || '')
                  .toLowerCase()
                  .includes(String(clause.user.fullName.contains).toLowerCase());
              }
              if (clause.place?.name?.contains) {
                return (p?.name || '')
                  .toLowerCase()
                  .includes(String(clause.place.name.contains).toLowerCase());
              }
              return false;
            });
          });
        }
        return list.map((r) => ({
          ...r,
          place: (() => {
            const p = places.find((x) => x.id === r.placeId);
            return p && args?.include?.place?.select
              ? projectFields(p, args.include.place.select)
              : p ?? null;
          })(),
          user: (() => {
            const u = users.find((x) => x.id === r.userId);
            return u && args?.include?.user?.select
              ? projectFields(u, args.include.user.select)
              : u ?? null;
          })(),
        }));
      },
      findUnique: async (args: any) => {
        const found = ratings.find((r) => r.id === args.where?.id);
        if (!found) return null;
        return args.select ? projectFields(found, args.select) : { ...found };
      },
      delete: async (args: any) => {
        const idx = ratings.findIndex((r) => r.id === args.where?.id);
        if (idx === -1) throw new Error('Rating not found');
        const [removed] = ratings.splice(idx, 1);
        return removed;
      },
      aggregate: async (args: any) => {
        const matched = ratings.filter((r) => r.placeId === args.where?.placeId);
        const count = matched.length;
        const avg =
          count > 0
            ? matched.reduce((sum, r) => sum + Number(r.score || 0), 0) / count
            : null;
        return {
          _avg: { score: avg },
          _count: { score: count },
        };
      },
    },
    post: {
      count: async (args?: any) => {
        if (!args?.where?.OR) return posts.length;
        return posts.filter((post) =>
          args.where.OR.some((c: any) =>
            c.content?.contains
              ? post.content
                  .toLowerCase()
                  .includes(String(c.content.contains).toLowerCase())
              : false,
          ),
        ).length;
      },
      findMany: async (args?: any) => {
        let list = [...posts];
        if (Array.isArray(args?.where?.OR)) {
          list = list.filter((post) =>
            args.where.OR.some((c: any) =>
              c.content?.contains
                ? post.content
                    .toLowerCase()
                    .includes(String(c.content.contains).toLowerCase())
                : false,
            ),
          );
        }
        return list.map((p) => ({
          ...p,
          user: (() => {
            const u = users.find((x) => x.id === p.userId)!;
            return {
              ...u,
              badge: getBadgeForUser(u),
            };
          })(),
          place: places.find((pl) => pl.id === p.placeId) ?? null,
          comments: [],
          likes: [],
        }));
      },
      findUnique: async (args: any) => {
        const found = posts.find((p) => p.id === args.where?.id);
        if (!found) return null;
        return args.select ? projectFields(found, args.select) : { ...found };
      },
      delete: async (args: any) => {
        const idx = posts.findIndex((p) => p.id === args.where?.id);
        if (idx === -1) throw new Error('Post not found');
        const [removed] = posts.splice(idx, 1);
        return removed;
      },
    },
    promotion: {
      findMany: async (args?: any) => {
        let list = [...promotions];
        const w = args?.where || {};
        if (typeof w.isFallback === 'boolean') {
          list = list.filter((pr) => Boolean(pr.isFallback) === w.isFallback);
        }
        if (w.status) {
          list = list.filter((pr) => pr.status === w.status);
        }
        if (w.startDate?.lte) {
          const limit = new Date(w.startDate.lte).getTime();
          list = list.filter((pr) => new Date(pr.startDate).getTime() <= limit);
        }
        if (w.endDate?.gte) {
          const limit = new Date(w.endDate.gte).getTime();
          list = list.filter((pr) => new Date(pr.endDate).getTime() >= limit);
        }
        if (Array.isArray(w.OR)) {
          list = list.filter((pr) =>
            w.OR.some((c: any) =>
              c.title?.contains
                ? pr.title.toLowerCase().includes(String(c.title.contains).toLowerCase())
                : false,
            ),
          );
        }
        return list.map((pr) => ({
          ...pr,
          place: places.find((pl) => pl.id === pr.placeId) ?? null,
          owner: users.find((u) => u.id === pr.ownerId) ?? null,
        }));
      },
      findUnique: async (args: any) => {
        const found = promotions.find((pr) => pr.id === args.where?.id);
        if (!found) return null;
        return {
          ...found,
          place: places.find((pl) => pl.id === found.placeId) ?? null,
          owner: users.find((u) => u.id === found.ownerId) ?? null,
        };
      },
      create: async (args: any) => {
        const created = {
          id: randomUUID(),
          isFallback: false,
          placeId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...args.data,
        };
        promotions.push(created);
        return {
          ...created,
          place: places.find((pl) => pl.id === created.placeId) ?? null,
          owner: users.find((u) => u.id === created.ownerId) ?? null,
        };
      },
      update: async (args: any) => {
        const idx = promotions.findIndex((pr) => pr.id === args.where?.id);
        if (idx === -1) throw new Error('Promotion not found');
        promotions[idx] = {
          ...promotions[idx],
          ...args.data,
          updatedAt: new Date(),
        };
        const updated = promotions[idx];
        return {
          ...updated,
          place: places.find((pl) => pl.id === updated.placeId) ?? null,
          owner: users.find((u) => u.id === updated.ownerId) ?? null,
        };
      },
      delete: async (args: any) => {
        const idx = promotions.findIndex((pr) => pr.id === args.where?.id);
        if (idx === -1) throw new Error('Promotion not found');
        const [removed] = promotions.splice(idx, 1);
        return removed;
      },
    },
    notification: {
      create: async (args: any) => {
        const created = {
          id: randomUUID(),
          createdAt: new Date(),
          ...args.data,
        };
        notifications.push(created);
        return created;
      },
    },
    $transaction: async <T>(callback: (tx: any) => Promise<T>): Promise<T> =>
      callback(prismaMock),
  };

  return {
    prismaMock,
    state: {
      badges,
      users,
      places,
      ratings,
      posts,
      rewards,
      rewardClaims,
      promotions,
      notifications,
    },
    ids: {
      adminId,
      ownerId,
      mahasiswaId,
      placeId,
      badgeBasicId,
      badgeMidId,
      rewardId,
      claimId,
      postId,
      reviewId,
      pendingPromoId,
      expiredPromoId,
    },
  };
}

describe('Admin CMS & Moderation Part 2 HTTP Boundary (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let jwtSecret: string;
  let prismaFixture: ReturnType<typeof createStatefulAdminCmsPrisma>;

  const issueToken = (user: Record<string, any>) =>
    jwtService.sign(
      { sub: user.id, email: user.email, role: user.role, type: 'access' },
      { secret: jwtSecret, expiresIn: '15m' },
    );

  beforeAll(async () => {
    const defaultHash = await hash('Password123!', 4);
    prismaFixture = createStatefulAdminCmsPrisma(defaultHash);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaFixture.prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    jwtService = app.get(JwtService);
    const configService = app.get(ConfigService);
    jwtSecret = resolveJwtSecret(configService, 'JWT_ACCESS_SECRET');
  });

  afterAll(async () => {
    await app.close();
  });

  it('melindungi seluruh endpoint Admin Bagian 2 dari request anonim (401) dan non-admin (403)', async () => {
    const mahasiswaToken = issueToken(prismaFixture.state.users[2]);
    const ownerToken = issueToken(prismaFixture.state.users[1]);

    await request(app.getHttpServer()).get('/api/rewards/admin').expect(401);
    await request(app.getHttpServer()).get('/api/places/admin/reviews').expect(401);
    await request(app.getHttpServer()).get('/api/places/admin/promotions').expect(401);

    await request(app.getHttpServer())
      .get('/api/rewards/admin')
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/rewards/admin/badges')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Illegal Badge',
        tierName: 'Illegal',
        minXp: 0,
        maxXp: 100,
        icon: 'star',
        badgeColor: '#FFFFFF',
      })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/places/admin/promotions/${prismaFixture.ids.pendingPromoId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'APPROVED' })
      .expect(403);
  });

  it('menjalankan CRUD Reward penuh dengan validasi URL R2 dan menyelesaikan klaim merchandise fisik (COMPLETED)', async () => {
    const adminToken = issueToken(prismaFixture.state.users[0]);

    await request(app.getHttpServer())
      .post('/api/rewards/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Sticker Pack Base64',
        rewardType: 'MERCHANDISE',
        pointCost: 50,
        stock: 10,
        merchant: 'pNongki',
        imageUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA',
      })
      .expect(400);

    const createRes = await request(app.getHttpServer())
      .post('/api/rewards/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Tote Bag Kanvas pNongki!',
        rewardType: 'MERCHANDISE',
        pointCost: 250,
        stock: 15,
        merchant: 'Official Merchandise pNongki!',
        imageUrl: 'https://cdn.pnongki.id/rewards/totebag.webp',
        description: 'Tote bag kanvas tebal untuk bawa laptop.',
        isActive: true,
      })
      .expect(201);

    const newRewardId = createRes.body.id;
    expect(createRes.body.title).toBe('Tote Bag Kanvas pNongki!');

    const patchRes = await request(app.getHttpServer())
      .patch(`/api/rewards/admin/${newRewardId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stock: 20, isActive: false })
      .expect(200);
    expect(patchRes.body.stock).toBe(20);
    expect(patchRes.body.isActive).toBe(false);

    const adminListRes = await request(app.getHttpServer())
      .get('/api/rewards/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminListRes.body.some((r: any) => r.id === newRewardId)).toBe(true);

    const publicListRes = await request(app.getHttpServer())
      .get('/api/rewards')
      .expect(200);
    expect(publicListRes.body.some((r: any) => r.id === newRewardId)).toBe(false);

    await request(app.getHttpServer())
      .delete(`/api/rewards/admin/${newRewardId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const claimsRes = await request(app.getHttpServer())
      .get('/api/rewards/admin/claims?search=MCH-AA11BB22')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(claimsRes.body).toHaveLength(1);
    expect(claimsRes.body[0].statusCode).toBe('MENUNGGU_PENGAMBILAN');

    await request(app.getHttpServer())
      .patch(`/api/rewards/admin/claims/${prismaFixture.ids.claimId}/complete`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ claimCode: 'SALAH-999' })
      .expect(400);

    const completeRes = await request(app.getHttpServer())
      .patch(`/api/rewards/admin/claims/${prismaFixture.ids.claimId}/complete`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ claimCode: 'mch-aa11bb22' })
      .expect(200);

    expect(completeRes.body.statusCode).toBe('COMPLETED');
    expect(completeRes.body.status).toBe('completed');
    expect(
      prismaFixture.state.notifications.some(
        (n) =>
          n.userId === prismaFixture.ids.mahasiswaId &&
          n.title.includes('Pengambilan Merchandise Selesai'),
      ),
    ).toBe(true);
  });

  it('menjalankan CRUD Badge XP dan menyinkronkan lencana profil pengguna', async () => {
    const adminToken = issueToken(prismaFixture.state.users[0]);
    const mahasiswaToken = issueToken(prismaFixture.state.users[2]);

    await request(app.getHttpServer())
      .post('/api/rewards/admin/badges')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Badge Invalid',
        tierName: 'Invalid Tier',
        minXp: 500,
        maxXp: 100,
        icon: 'star',
        badgeColor: '#10B981',
      })
      .expect(400);

    const createBadgeRes = await request(app.getHttpServer())
      .post('/api/rewards/admin/badges')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Kurator Kampus',
        tierName: 'Emerald Tier Card',
        minXp: 230,
        maxXp: 499,
        icon: 'local_cafe',
        badgeColor: '#10B981',
        description: 'Aktif mengkurasi spot kampus',
        perks: ['Lencana hijau emerald'],
      })
      .expect(201);

    const createdBadgeId = createBadgeRes.body.id;

    // Mahasiswa has xpPoints=240, so syncing should switch her badge to Kurator Kampus (minXp=230)
    const profileRes = await request(app.getHttpServer())
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .expect(200);
    expect(profileRes.body.badge?.name).toBe('Kurator Kampus');

    const updateBadgeRes = await request(app.getHttpServer())
      .patch(`/api/rewards/admin/badges/${createdBadgeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Kurator Senior', minXp: 235 })
      .expect(200);
    expect(updateBadgeRes.body.name).toBe('Kurator Senior');

    await request(app.getHttpServer())
      .delete(`/api/rewards/admin/badges/${createdBadgeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const revertedProfile = await request(app.getHttpServer())
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .expect(200);
    expect(revertedProfile.body.badge?.name).toBe('Hobi Nugas');
  });

  it('memoderasi Feeds dan Ulasan tempat beserta penghitungan ulang rating tempat', async () => {
    const adminToken = issueToken(prismaFixture.state.users[0]);

    const feedsRes = await request(app.getHttpServer())
      .get('/api/posts?search=spam')
      .expect(200);
    expect(feedsRes.body.data).toHaveLength(1);

    await request(app.getHttpServer())
      .delete(`/api/posts/${prismaFixture.ids.postId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(prismaFixture.state.posts).toHaveLength(0);

    const reviewsRes = await request(app.getHttpServer())
      .get('/api/places/admin/reviews?search=judi')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(reviewsRes.body).toHaveLength(1);
    expect(reviewsRes.body[0].placeName).toBe('Koffie & Co. Dago');

    const deleteReviewRes = await request(app.getHttpServer())
      .delete(`/api/places/admin/reviews/${prismaFixture.ids.reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(deleteReviewRes.body.deleted).toBe(true);
    expect(deleteReviewRes.body.placeRating.reviewCount).toBe(0);
    expect(prismaFixture.state.places[0].reviewCount).toBe(0);
  });

  it('menyetujui banner promosi Owner dan menyajikan hanya banner aktif di endpoint publik Beranda', async () => {
    const adminToken = issueToken(prismaFixture.state.users[0]);

    // Before approval, active public list has 0 active banners (expiredPromoId is expired)
    const beforePublic = await request(app.getHttpServer())
      .get('/api/places/promotions/active')
      .expect(200);
    expect(beforePublic.body).toHaveLength(0);

    // Fallback banner without placeId or dates appears when no promo is active
    const fallbackCreate = await request(app.getHttpServer())
      .post('/api/places/admin/promotions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        isFallback: true,
        title: 'Spot Pilihan pNongki Bandung',
        subtitle: 'Rekomendasi utama saat tidak ada promo aktif',
        bannerUrl: 'https://cdn.pnongki.id/promotions/fallback-hero.webp',
        status: 'APPROVED',
      })
      .expect(201);
    expect(fallbackCreate.body.isFallback).toBe(true);
    expect(fallbackCreate.body.placeId).toBeNull();

    const fallbackPublic = await request(app.getHttpServer())
      .get('/api/places/promotions/active')
      .expect(200);
    expect(fallbackPublic.body).toHaveLength(1);
    expect(fallbackPublic.body[0].id).toBe(fallbackCreate.body.id);

    const approveRes = await request(app.getHttpServer())
      .patch(`/api/places/admin/promotions/${prismaFixture.ids.pendingPromoId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'APPROVED',
        adminNotes: 'Desain banner disetujui tayang di Beranda.',
      })
      .expect(200);
    expect(approveRes.body.status).toBe('APPROVED');

    // Once a promo is active, only active promos are returned (not fallback)
    const afterPublic = await request(app.getHttpServer())
      .get('/api/places/promotions/active')
      .expect(200);
    expect(afterPublic.body).toHaveLength(1);
    expect(afterPublic.body[0].id).toBe(prismaFixture.ids.pendingPromoId);
    expect(afterPublic.body[0].title).toBe('Diskon 30% Ngopi Akhir Pekan');

    // Also test direct CMS create & delete
    const todayStr = new Date().toISOString().slice(0, 10);
    const nextWeekStr = new Date(Date.now() + 7 * 86400000)
      .toISOString()
      .slice(0, 10);
    const cmsCreate = await request(app.getHttpServer())
      .post('/api/places/admin/promotions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        placeId: prismaFixture.ids.placeId,
        title: 'Banner Resmi Admin Kampus',
        subtitle: 'Spot nugas pilihan minggu ini',
        bannerUrl: 'https://cdn.pnongki.id/promotions/cms-admin.webp',
        startDate: todayStr,
        endDate: nextWeekStr,
        status: 'APPROVED',
      })
      .expect(201);

    const twoActive = await request(app.getHttpServer())
      .get('/api/places/promotions/active')
      .expect(200);
    expect(twoActive.body).toHaveLength(2);

    await request(app.getHttpServer())
      .delete(`/api/places/admin/promotions/${cmsCreate.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/places/admin/promotions/${fallbackCreate.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});

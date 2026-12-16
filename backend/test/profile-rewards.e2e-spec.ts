import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  BusinessClaimStatus,
  ClaimStatus,
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
  PostType,
  RewardType,
  UserRole,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { resolveJwtSecret } from '../src/auth/auth.types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface InMemoryBadge {
  id: string;
  name: string;
  tierName: string;
  minXp: number;
  maxXp: number;
  icon: string;
  badgeColor: string;
  description: string;
  perks: string[];
}

interface InMemoryUser {
  id: string;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  campus: string;
  avatarUrl: string | null;
  role: UserRole;
  isActive: boolean;
  xpPoints: number;
  pointsBalance: number;
  pointsExpiry: Date | null;
  badgeId: string | null;
  createdAt: Date;
}

interface InMemoryPlace {
  id: string;
  slug: string;
  name: string;
  category: PlaceCategory;
  address: string;
  city: string;
  coverImageUrl: string | null;
  status: PlaceStatus;
  partnershipStatus: PartnershipStatus;
  isPartner: boolean;
  addedById: string | null;
  ownerId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface InMemoryReward {
  id: string;
  title: string;
  rewardType: RewardType;
  pointCost: number;
  stock: number;
  voucherCode: string | null;
  merchant: string;
  imageUrl: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
}

interface InMemoryRewardClaim {
  id: string;
  userId: string;
  rewardId: string;
  claimCode: string;
  status: ClaimStatus;
  createdAt: Date;
}

interface InMemoryFavorite {
  userId: string;
  placeId: string;
  createdAt: Date;
}

interface InMemoryNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  targetUrl: string | null;
  createdAt: Date;
}

interface InMemoryBusinessClaim {
  id: string;
  userId: string;
  placeId: string | null;
  businessName: string;
  contactPerson: string;
  whatsappNumber: string;
  socialMediaLink: string | null;
  status: BusinessClaimStatus;
  adminNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const BADGE_STARTER: InMemoryBadge = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'Warga Baru',
  tierName: 'Silver Member Card',
  minXp: 0,
  maxXp: 149,
  icon: 'eco',
  badgeColor: '#94A3B8',
  description: 'Level awal anggota pNongki!',
  perks: ['Akses direktori kafe', 'Tulis ulasan'],
};

const BADGE_NUGAS: InMemoryBadge = {
  id: '00000000-0000-0000-0000-000000000002',
  name: 'Hobi Nugas',
  tierName: 'Sapphire Blue Member Card',
  minXp: 150,
  maxXp: 499,
  icon: 'laptop_chromebook',
  badgeColor: '#38BDF8',
  description: 'Mahasiswa aktif pencari spot produktif.',
  perks: ['Tukar poin voucer', 'Lencana biru eksklusif'],
};

function createStatefulProfileRewardsPrisma() {
  const badges: InMemoryBadge[] = [BADGE_NUGAS, BADGE_STARTER];
  const users: InMemoryUser[] = [
    {
      id: '30000000-0000-0000-0000-000000000004',
      email: 'mahasiswa@pnongki.id',
      fullName: 'Mahasiswa Uji pNongki',
      phoneNumber: '0813-0000-0004',
      campus: 'Institut Teknologi Bandung',
      avatarUrl: null,
      role: UserRole.MAHASISWA,
      isActive: true,
      xpPoints: 180,
      pointsBalance: 160,
      pointsExpiry: new Date('2026-12-31T00:00:00.000Z'),
      badgeId: BADGE_NUGAS.id,
      createdAt: new Date('2026-10-01T08:00:00.000Z'),
    },
    {
      id: '30000000-0000-0000-0000-000000000002',
      email: 'admin@admin.pnongki',
      fullName: 'Admin Kurasi pNongki',
      phoneNumber: '0811-0000-0002',
      campus: 'pNongki Moderation Team',
      avatarUrl: null,
      role: UserRole.ADMIN,
      isActive: true,
      xpPoints: 600,
      pointsBalance: 500,
      pointsExpiry: null,
      badgeId: BADGE_NUGAS.id,
      createdAt: new Date('2026-10-01T08:00:00.000Z'),
    },
  ];
  const places: InMemoryPlace[] = [
    {
      id: '20000000-0000-0000-0000-000000000001',
      slug: 'koffie-co',
      name: 'Koffie & Co. Dago',
      category: PlaceCategory.NUGAS,
      address: 'Jl. Dago No. 112',
      city: 'Dago, Bandung',
      coverImageUrl: 'https://cdn.pnongki.id/places/koffie.webp',
      status: PlaceStatus.APPROVED,
      partnershipStatus: PartnershipStatus.NONE,
      isPartner: false,
      addedById: null,
      ownerId: null,
      createdAt: new Date('2026-10-02T08:00:00.000Z'),
      updatedAt: new Date('2026-10-02T08:00:00.000Z'),
    },
  ];
  const rewards: InMemoryReward[] = [
    {
      id: '10000000-0000-0000-0000-000000000003',
      title: 'Voucer Potongan Rp 25.000 Ruang Teduh',
      rewardType: RewardType.VOUCHER,
      pointCost: 100,
      stock: 5,
      voucherCode: 'TEDUH25K',
      merchant: 'Ruang Teduh Backyard Cafe',
      imageUrl: 'https://cdn.pnongki.id/rewards/teduh.webp',
      description: 'Potongan langsung Rp 25.000.',
      isActive: true,
      createdAt: new Date('2026-10-01T00:00:00.000Z'),
    },
    {
      id: '10000000-0000-0000-0000-000000000001',
      title: 'Tumbler Stainless pNongki!',
      rewardType: RewardType.MERCHANDISE,
      pointCost: 300,
      stock: 2,
      voucherCode: null,
      merchant: 'Official Merchandise pNongki!',
      imageUrl: 'https://cdn.pnongki.id/rewards/tumbler.webp',
      description: 'Tumbler komunitas eksklusif.',
      isActive: true,
      createdAt: new Date('2026-10-02T00:00:00.000Z'),
    },
    {
      id: '10000000-0000-0000-0000-000000000009',
      title: 'Voucer Stok Habis',
      rewardType: RewardType.VOUCHER,
      pointCost: 50,
      stock: 0,
      voucherCode: 'SOLDOUT50',
      merchant: 'Mitra Test',
      imageUrl: 'https://cdn.pnongki.id/rewards/empty.webp',
      description: 'Stok habis.',
      isActive: true,
      createdAt: new Date('2026-10-03T00:00:00.000Z'),
    },
    {
      id: '10000000-0000-0000-0000-000000000010',
      title: 'Hadiah Nonaktif',
      rewardType: RewardType.VOUCHER,
      pointCost: 10,
      stock: 10,
      voucherCode: 'INACTIVE',
      merchant: 'Hidden Merchant',
      imageUrl: 'https://cdn.pnongki.id/rewards/inactive.webp',
      description: 'Nonaktif.',
      isActive: false,
      createdAt: new Date('2026-10-04T00:00:00.000Z'),
    },
  ];
  const rewardClaims: InMemoryRewardClaim[] = [];
  const favorites: InMemoryFavorite[] = [];
  const notifications: InMemoryNotification[] = [
    {
      id: '40000000-0000-0000-0000-000000000001',
      userId: '30000000-0000-0000-0000-000000000004',
      title: 'Selamat Datang di pNongki!',
      message: 'Mulai jelajahi spot nugas favorit di Bandung.',
      type: 'info',
      isRead: false,
      targetUrl: '#explore',
      createdAt: new Date('2026-10-05T08:00:00.000Z'),
    },
  ];
  const businessClaims: InMemoryBusinessClaim[] = [];
  const ratings: Array<{
    id: string;
    userId: string;
    createdAt: Date;
    place: { name: string };
  }> = [
    {
      id: randomUUID(),
      userId: '30000000-0000-0000-0000-000000000004',
      createdAt: new Date('2026-10-06T10:00:00.000Z'),
      place: { name: 'Koffie & Co. Dago' },
    },
  ];
  const posts: Array<{
    id: string;
    userId: string;
    postType: PostType;
    content: string;
    createdAt: Date;
  }> = [];

  const cloneState = () => ({
    users: users.map((u) => ({ ...u })),
    places: places.map((p) => ({ ...p })),
    rewards: rewards.map((r) => ({ ...r })),
    rewardClaims: rewardClaims.map((c) => ({ ...c })),
    notifications: notifications.map((n) => ({ ...n })),
    businessClaims: businessClaims.map((b) => ({ ...b })),
  });

  const restoreState = (snapshot: ReturnType<typeof cloneState>) => {
    users.splice(0, users.length, ...snapshot.users);
    places.splice(0, places.length, ...snapshot.places);
    rewards.splice(0, rewards.length, ...snapshot.rewards);
    rewardClaims.splice(0, rewardClaims.length, ...snapshot.rewardClaims);
    notifications.splice(0, notifications.length, ...snapshot.notifications);
    businessClaims.splice(0, businessClaims.length, ...snapshot.businessClaims);
  };

  const client: any = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    badge: {
      findMany: vi.fn(async ({ orderBy }: any = {}) => {
        const list = badges.map((b) => ({ ...b }));
        if (orderBy?.minXp === 'asc') {
          list.sort((a, b) => a.minXp - b.minXp);
        }
        return list;
      }),
      findFirst: vi.fn(async ({ where, orderBy }: any = {}) => {
        let filtered = badges.slice();
        if (where?.minXp?.lte !== undefined) {
          filtered = filtered.filter((b) => b.minXp <= where.minXp.lte);
        }
        if (orderBy?.minXp === 'desc') {
          filtered.sort((a, b) => b.minXp - a.minXp);
        }
        return filtered[0] ? { ...filtered[0] } : null;
      }),
    },
    user: {
      findUnique: vi.fn(async ({ where, include }: any) => {
        const found = users.find((u) => u.id === where.id || (where.email && u.email === where.email));
        if (!found) return null;
        const copy: any = { ...found };
        if (include?.badge) {
          copy.badge = badges.find((b) => b.id === found.badgeId) ?? null;
        }
        return copy;
      }),
      update: vi.fn(async ({ where, data, include }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error('User not found');
        const next: InMemoryUser = { ...users[idx] };
        if (data.fullName !== undefined) next.fullName = data.fullName;
        if (data.phoneNumber !== undefined) next.phoneNumber = data.phoneNumber;
        if (data.campus !== undefined) next.campus = data.campus;
        if (data.avatarUrl !== undefined) next.avatarUrl = data.avatarUrl;
        if (data.role !== undefined) next.role = data.role;
        if (data.badgeId !== undefined) next.badgeId = data.badgeId;
        users[idx] = next;
        const copy: any = { ...next };
        if (include?.badge) {
          copy.badge = badges.find((b) => b.id === next.badgeId) ?? null;
        }
        return copy;
      }),
      updateMany: vi.fn(async ({ where, data }: any) => {
        let count = 0;
        for (let i = 0; i < users.length; i += 1) {
          const u = users[i];
          if (where.id && u.id !== where.id) continue;
          if (
            where.pointsBalance?.gte !== undefined &&
            u.pointsBalance < where.pointsBalance.gte
          ) {
            continue;
          }
          if (data.pointsBalance?.decrement !== undefined) {
            users[i] = {
              ...u,
              pointsBalance: u.pointsBalance - data.pointsBalance.decrement,
            };
          }
          count += 1;
        }
        return { count };
      }),
    },
    place: {
      count: vi.fn(async ({ where }: any = {}) => {
        return places.filter((p) => {
          if (where?.addedById && p.addedById !== where.addedById) return false;
          if (where?.OR) {
            const matchedOr = where.OR.some(
              (cond: any) =>
                (cond.addedById && p.addedById === cond.addedById) ||
                (cond.ownerId && p.ownerId === cond.ownerId),
            );
            if (!matchedOr) return false;
          }
          if (where?.partnershipStatus?.in) {
            return where.partnershipStatus.in.includes(p.partnershipStatus);
          }
          return true;
        }).length;
      }),
      findMany: vi.fn(async ({ where }: any = {}) => {
        return places
          .filter((p) => {
            if (where?.addedById && p.addedById !== where.addedById) return false;
            if (where?.partnershipStatus?.not) {
              return p.partnershipStatus !== where.partnershipStatus.not;
            }
            return true;
          })
          .map((p) => ({ ...p }));
      }),
      findUnique: vi.fn(async ({ where }: any) => {
        const found = places.find((p) => p.id === where.id);
        return found ? { ...found } : null;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = places.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error('Place not found');
        places[idx] = { ...places[idx], ...data, updatedAt: new Date() };
        return { ...places[idx] };
      }),
    },
    rating: {
      count: vi.fn(async ({ where }: any = {}) =>
        ratings.filter((r) => !where?.userId || r.userId === where.userId).length,
      ),
      findMany: vi.fn(async ({ where }: any = {}) =>
        ratings.filter((r) => !where?.userId || r.userId === where.userId),
      ),
    },
    post: {
      count: vi.fn(async ({ where }: any = {}) =>
        posts.filter((p) => {
          if (where?.userId && p.userId !== where.userId) return false;
          if (where?.postType && p.postType !== where.postType) return false;
          return true;
        }).length,
      ),
      findMany: vi.fn(async ({ where }: any = {}) =>
        posts.filter((p) => !where?.userId || p.userId === where.userId),
      ),
    },
    reward: {
      findMany: vi.fn(async ({ where }: any = {}) => {
        return rewards
          .filter((r) => {
            if (where?.isActive !== undefined && r.isActive !== where.isActive) {
              return false;
            }
            if (where?.rewardType && r.rewardType !== where.rewardType) {
              return false;
            }
            return true;
          })
          .sort((a, b) => a.pointCost - b.pointCost)
          .map((r) => ({ ...r }));
      }),
      findUnique: vi.fn(async ({ where }: any) => {
        const found = rewards.find((r) => r.id === where.id);
        return found ? { ...found } : null;
      }),
      updateMany: vi.fn(async ({ where, data }: any) => {
        let count = 0;
        for (let i = 0; i < rewards.length; i += 1) {
          const r = rewards[i];
          if (where.id && r.id !== where.id) continue;
          if (where.isActive !== undefined && r.isActive !== where.isActive) continue;
          if (where.stock?.gt !== undefined && r.stock <= where.stock.gt) continue;
          if (data.stock?.decrement !== undefined) {
            rewards[i] = { ...r, stock: r.stock - data.stock.decrement };
          }
          count += 1;
        }
        return { count };
      }),
    },
    rewardClaim: {
      findMany: vi.fn(async ({ where, include }: any = {}) => {
        return rewardClaims
          .filter((c) => !where?.userId || c.userId === where.userId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((c) => ({
            ...c,
            ...(include?.reward
              ? { reward: rewards.find((r) => r.id === c.rewardId) ?? null }
              : {}),
          }));
      }),
      create: vi.fn(async ({ data }: any) => {
        const created: InMemoryRewardClaim = {
          id: randomUUID(),
          userId: data.userId,
          rewardId: data.rewardId,
          claimCode: data.claimCode,
          status: data.status ?? ClaimStatus.MENUNGGU_PENGAMBILAN,
          createdAt: new Date(Date.now() + rewardClaims.length * 100),
        };
        rewardClaims.push(created);
        return { ...created };
      }),
    },
    favorite: {
      findMany: vi.fn(async ({ where }: any = {}) =>
        favorites
          .filter((f) => f.userId === where.userId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((f) => ({ ...f })),
      ),
      findUnique: vi.fn(async ({ where }: any) => {
        const found = favorites.find(
          (f) =>
            f.userId === where.userId_placeId.userId &&
            f.placeId === where.userId_placeId.placeId,
        );
        return found ? { ...found } : null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const created: InMemoryFavorite = {
          userId: data.userId,
          placeId: data.placeId,
          createdAt: new Date(),
        };
        favorites.push(created);
        return { ...created };
      }),
      delete: vi.fn(async ({ where }: any) => {
        const idx = favorites.findIndex(
          (f) =>
            f.userId === where.userId_placeId.userId &&
            f.placeId === where.userId_placeId.placeId,
        );
        if (idx === -1) throw new Error('Favorite not found');
        const [removed] = favorites.splice(idx, 1);
        return removed;
      }),
      deleteMany: vi.fn(async ({ where }: any) => {
        let count = 0;
        for (let i = favorites.length - 1; i >= 0; i -= 1) {
          if (favorites[i].userId === where.userId) {
            favorites.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      }),
    },
    notification: {
      findMany: vi.fn(async ({ where }: any = {}) =>
        notifications
          .filter((n) => n.userId === where.userId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((n) => ({ ...n })),
      ),
      create: vi.fn(async ({ data }: any) => {
        const created: InMemoryNotification = {
          id: randomUUID(),
          userId: data.userId,
          title: data.title,
          message: data.message,
          type: data.type ?? 'info',
          isRead: Boolean(data.isRead),
          targetUrl: data.targetUrl ?? null,
          createdAt: new Date(Date.now() + notifications.length * 100),
        };
        notifications.push(created);
        return { ...created };
      }),
      updateMany: vi.fn(async ({ where, data }: any) => {
        let count = 0;
        for (let i = 0; i < notifications.length; i += 1) {
          const n = notifications[i];
          if (where.id && typeof where.id === 'string' && n.id !== where.id) continue;
          if (where.id?.in && !where.id.in.includes(n.id)) continue;
          if (where.userId && n.userId !== where.userId) continue;
          if (where.isRead !== undefined && n.isRead !== where.isRead) continue;
          notifications[i] = { ...n, isRead: Boolean(data.isRead) };
          count += 1;
        }
        return { count };
      }),
      deleteMany: vi.fn(async ({ where }: any) => {
        let count = 0;
        for (let i = notifications.length - 1; i >= 0; i -= 1) {
          const n = notifications[i];
          if (where.id && typeof where.id === 'string' && n.id !== where.id) continue;
          if (where.id?.in && !where.id.in.includes(n.id)) continue;
          if (where.userId && n.userId !== where.userId) continue;
          notifications.splice(i, 1);
          count += 1;
        }
        return { count };
      }),
    },
    businessClaim: {
      count: vi.fn(async ({ where }: any = {}) =>
        businessClaims.filter((c) => {
          if (where?.userId && c.userId !== where.userId) return false;
          if (where?.status?.in && !where.status.in.includes(c.status)) return false;
          return true;
        }).length,
      ),
      findFirst: vi.fn(async ({ where }: any = {}) => {
        const found = businessClaims.find((c) => {
          if (where?.userId && c.userId !== where.userId) return false;
          if (where?.placeId && c.placeId !== where.placeId) return false;
          if (where?.status?.in && !where.status.in.includes(c.status)) return false;
          return true;
        });
        return found ? { ...found } : null;
      }),
      findMany: vi.fn(async ({ where, include }: any = {}) =>
        businessClaims
          .filter((c) => !where?.userId || c.userId === where.userId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((c) => ({
            ...c,
            ...(include?.place
              ? {
                  place: c.placeId
                    ? (places.find((p) => p.id === c.placeId) ?? null)
                    : null,
                }
              : {}),
          })),
      ),
      create: vi.fn(async ({ data }: any) => {
        const now = new Date();
        const created: InMemoryBusinessClaim = {
          id: randomUUID(),
          userId: data.userId,
          placeId: data.placeId ?? null,
          businessName: data.businessName,
          contactPerson: data.contactPerson,
          whatsappNumber: data.whatsappNumber,
          socialMediaLink: data.socialMediaLink ?? null,
          status: data.status ?? BusinessClaimStatus.PENDING,
          adminNotes: data.adminNotes ?? null,
          createdAt: now,
          updatedAt: now,
        };
        businessClaims.push(created);
        return { ...created };
      }),
    },
    $transaction: vi.fn(async (callback: (tx: any) => Promise<any>) => {
      const snapshot = cloneState();
      try {
        return await callback(client);
      } catch (err) {
        restoreState(snapshot);
        throw err;
      }
    }),
  };

  return { client, users, rewards, rewardClaims, notifications, places };
}

describe('Profile, Favorites, Notifications, Business Claims & Atomic Rewards (HTTP e2e)', () => {
  let app: INestApplication<App>;
  let studentToken: string;
  let adminToken: string;
  let store: ReturnType<typeof createStatefulProfileRewardsPrisma>;

  beforeEach(async () => {
    store = createStatefulProfileRewardsPrisma();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(store.client)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    const jwtService = moduleFixture.get(JwtService);
    const configService = moduleFixture.get(ConfigService);
    const accessSecret = resolveJwtSecret(configService, 'JWT_ACCESS_SECRET');

    studentToken = await jwtService.signAsync(
      {
        sub: store.users[0].id,
        email: store.users[0].email,
        role: store.users[0].role,
        type: 'access',
      },
      { secret: accessSecret },
    );

    adminToken = await jwtService.signAsync(
      {
        sub: store.users[1].id,
        email: store.users[1].email,
        role: store.users[1].role,
        type: 'access',
      },
      { secret: accessSecret },
    );
  });

  afterEach(async () => {
    await app.close();
  });

  it('serves JWT profile, updates avatarUrl cleanly (rejects Base64/spoofed fields), and returns activity stats', async () => {
    await request(app.getHttpServer()).get('/api/users/profile').expect(401);

    const profileRes = await request(app.getHttpServer())
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);

    expect(profileRes.body.email).toBe('mahasiswa@pnongki.id');
    expect(profileRes.body.badge?.name).toBe('Hobi Nugas');
    expect(profileRes.body.xpPoints).toBe(180);

    await request(app.getHttpServer())
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        avatarUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ',
      })
      .expect(400);

    await request(app.getHttpServer())
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        name: 'Spoof Balance',
        pointsBalance: 99999,
      })
      .expect(400);

    const updatedRes = await request(app.getHttpServer())
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        name: 'Mahasiswa ITB Verified',
        campus: 'ITB Ganesha',
        avatarUrl: 'https://cdn.pnongki.id/avatars/mahasiswa.webp',
      })
      .expect(200);

    expect(updatedRes.body.name).toBe('Mahasiswa ITB Verified');
    expect(updatedRes.body.campus).toBe('ITB Ganesha');
    expect(updatedRes.body.avatarUrl).toBe('https://cdn.pnongki.id/avatars/mahasiswa.webp');

    const activityRes = await request(app.getHttpServer())
      .get('/api/users/activity')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);

    expect(activityRes.body.reviewsCount).toBe(1);
    expect(Array.isArray(activityRes.body.logs)).toBe(true);
    expect(activityRes.body.logs[0].activity).toContain('Koffie & Co. Dago');
  });

  it('serves active rewards (without public voucherCode) and ordered badges from Prisma', async () => {
    const rewardsRes = await request(app.getHttpServer())
      .get('/api/rewards')
      .expect(200);

    expect(rewardsRes.body.length).toBe(3);
    expect(rewardsRes.body.every((r: any) => r.isActive === true)).toBe(true);
    expect(rewardsRes.body.every((r: any) => r.voucherCode === undefined)).toBe(true);

    const badgesRes = await request(app.getHttpServer())
      .get('/api/rewards/badges')
      .expect(200);

    expect(badgesRes.body.map((b: any) => b.name)).toEqual([
      'Warga Baru',
      'Hobi Nugas',
    ]);
  });

  it('claims reward atomically, rejects insufficient points without mutating stock, and rejects out-of-stock or inactive rewards', async () => {
    await request(app.getHttpServer())
      .post('/api/rewards/claim')
      .send({ rewardId: '10000000-0000-0000-0000-000000000003' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/rewards/claim')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        rewardId: '10000000-0000-0000-0000-000000000003',
        currentPoints: 9999,
      })
      .expect(400);

    // Points insufficient: student has 160 points, tumbler costs 300.
    // Must return 400 AND rollback the stock decrement on Tumbler (remains 2).
    await request(app.getHttpServer())
      .post('/api/rewards/claim')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rewardId: '10000000-0000-0000-0000-000000000001' })
      .expect(400);
    expect(store.rewards.find((r) => r.id.endsWith('0001'))?.stock).toBe(2);

    // Out of stock reward returns 409 and leaves pointsBalance untouched (160).
    await request(app.getHttpServer())
      .post('/api/rewards/claim')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rewardId: '10000000-0000-0000-0000-000000000009' })
      .expect(409);
    expect(store.users[0].pointsBalance).toBe(160);

    // Inactive reward returns 404.
    await request(app.getHttpServer())
      .post('/api/rewards/claim')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rewardId: '10000000-0000-0000-0000-000000000010' })
      .expect(404);

    // Valid reward claim succeeds atomically (cost 100, remaining 60, stock 5 -> 4).
    const claimRes = await request(app.getHttpServer())
      .post('/api/rewards/claim')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rewardId: '10000000-0000-0000-0000-000000000003' })
      .expect(201);

    expect(claimRes.body.remainingPoints).toBe(60);
    expect(claimRes.body.remainingStock).toBe(4);
    expect(claimRes.body.ticket.claimCode).toMatch(/^VCR-[A-F0-9]{8}$/);
    expect(claimRes.body.ticket.voucherCode).toBe('TEDUH25K');
    expect(claimRes.body.ticket.status).toBe('completed');
    expect(store.users[0].pointsBalance).toBe(60);
    expect(store.rewards.find((r) => r.id.endsWith('0003'))?.stock).toBe(4);

    const myClaimsRes = await request(app.getHttpServer())
      .get('/api/rewards/my-claims')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(myClaimsRes.body).toHaveLength(1);
    expect(myClaimsRes.body[0].claimCode).toBe(claimRes.body.ticket.claimCode);

    // Notification for reward claim was also created persistently.
    const notifsRes = await request(app.getHttpServer())
      .get('/api/users/notifications')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(
      notifsRes.body.some(
        (n: any) => n.type === 'reward_claim' && n.isUnread === true,
      ),
    ).toBe(true);
  });

  it('toggles favorites idempotently via JWT and persists notification read updates', async () => {
    const placeId = '20000000-0000-0000-0000-000000000001';

    await request(app.getHttpServer())
      .post('/api/users/favorites')
      .send({ placeId })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/users/favorites')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ placeId: '20000000-0000-0000-0000-000000000999' })
      .expect(404);

    const addFavRes = await request(app.getHttpServer())
      .post('/api/users/favorites')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ placeId })
      .expect(201);
    expect(addFavRes.body.isFavorited).toBe(true);
    expect(addFavRes.body.favorites).toEqual([placeId]);

    const getFavRes = await request(app.getHttpServer())
      .get('/api/users/favorites')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(getFavRes.body).toEqual([placeId]);

    const removeFavRes = await request(app.getHttpServer())
      .post('/api/users/favorites')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ placeId })
      .expect(201);
    expect(removeFavRes.body.isFavorited).toBe(false);
    expect(removeFavRes.body.favorites).toEqual([]);

    // Cross-user isolation on notifications mark-read: admin cannot mark student notif read.
    const notifId = '40000000-0000-0000-0000-000000000001';
    const adminAttempt = await request(app.getHttpServer())
      .post('/api/users/notifications/read')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ notifId })
      .expect(201);
    expect(adminAttempt.body.updatedCount).toBe(0);

    // Owner marks notification read persistently.
    const readRes = await request(app.getHttpServer())
      .patch(`/api/users/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(readRes.body.updatedCount).toBe(1);

    const afterReadNotifs = await request(app.getHttpServer())
      .get('/api/users/notifications')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    const targetNotif = afterReadNotifs.body.find((n: any) => n.id === notifId);
    expect(targetNotif?.isRead).toBe(true);
    expect(targetNotif?.isUnread).toBe(false);
  });

  it('submits business claim from MAHASISWA with proofUrl, triggers confirmation notification, and blocks ADMIN', async () => {
    const placeId = '20000000-0000-0000-0000-000000000001';

    await request(app.getHttpServer())
      .post('/api/users/business-claim')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        placeId,
        businessName: 'Koffie & Co. Dago',
        contactPerson: 'Admin Test',
        whatsappNumber: '081234567890',
      })
      .expect(403);

    const claimRes = await request(app.getHttpServer())
      .post('/api/users/business-claim')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        placeId,
        businessName: 'Koffie & Co. Dago',
        contactPerson: 'Mahasiswa Owner (Owner)',
        whatsappNumber: '081234567890',
        socialMediaLink: '@koffieco.dago',
        proofUrl: 'https://cdn.pnongki.id/general/bukti-outlet.webp',
        legalDoc: 'NIB-99887766',
        partnershipType: 'reservasi, verified_badge',
      })
      .expect(201);

    expect(claimRes.body.success).toBe(true);
    expect(claimRes.body.ticketCode).toMatch(/^PTR-[A-F0-9]{6}$/);
    expect(store.places[0].partnershipStatus).toBe(PartnershipStatus.PENDING);

    const listRes = await request(app.getHttpServer())
      .get('/api/users/business-claims')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].status).toBe('pending');
    expect(listRes.body[0].adminNotes).toContain(
      'https://cdn.pnongki.id/general/bukti-outlet.webp',
    );

    const notifsRes = await request(app.getHttpServer())
      .get('/api/users/notifications')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(
      notifsRes.body.some(
        (n: any) =>
          n.type === 'business_claim' &&
          n.message.includes(claimRes.body.ticketCode),
      ),
    ).toBe(true);
  });
});

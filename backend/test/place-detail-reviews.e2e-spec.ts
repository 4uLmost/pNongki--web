import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
  UserRole,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { resolveJwtSecret } from '../src/auth/auth.types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface InMemoryUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  campus: string;
  role: UserRole;
  xpPoints: number;
  pointsBalance: number;
  badgeId: string | null;
}

interface InMemoryRating {
  id: string;
  placeId: string;
  userId: string;
  score: number;
  reviewText: string;
  photoUrls: string[];
  visitWith: string | null;
  facilityScore: number | null;
  atmosphereScore: number | null;
  valueScore: number | null;
  serviceScore: number | null;
  ownerReply: string | null;
  ownerRepliedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface InMemoryPlace {
  id: string;
  slug: string;
  name: string;
  category: PlaceCategory;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string | null;
  rating: number;
  reviewCount: number;
  priceRange: string | null;
  openStatus: string | null;
  isPartner: boolean;
  partnershipStatus: PartnershipStatus;
  status: PlaceStatus;
  addedById: string | null;
  ownerId: string | null;
  createdAt: Date;
  updatedAt: Date;
  detail: {
    id: string;
    placeId: string;
    description: string | null;
    openingHours: Record<string, string>;
    facilities: string[];
    recommendedMenu: string | null;
    menus: unknown[];
    menuImages: string[];
    venuePhotos: string[];
    bookingUrl: string | null;
    contactPhone: string | null;
    instagram: string | null;
  };
}

const BADGE_STARTER = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'Warga Baru',
  tierName: 'Silver Member Card',
  minXp: 0,
  maxXp: 99,
  icon: 'eco',
  badgeColor: '#94A3B8',
};

const BADGE_EXPLORER = {
  id: '00000000-0000-0000-0000-000000000002',
  name: 'Penjelajah',
  tierName: 'Gold Member Card',
  minXp: 100,
  maxXp: 299,
  icon: 'explore',
  badgeColor: '#56650F',
};

function createStatefulPlacePrisma() {
  const badges = [BADGE_STARTER, BADGE_EXPLORER];
  const users: InMemoryUser[] = [
    {
      id: '30000000-0000-0000-0000-000000000011',
      email: 'reviewer-a@pnongki.id',
      fullName: 'Raka Pratama',
      avatarUrl: null,
      campus: 'Institut Teknologi Bandung',
      role: UserRole.MAHASISWA,
      xpPoints: 90,
      pointsBalance: 40,
      badgeId: BADGE_STARTER.id,
    },
    {
      id: '30000000-0000-0000-0000-000000000012',
      email: 'reviewer-b@pnongki.id',
      fullName: 'Nadia Larasati',
      avatarUrl: 'https://cdn.pnongki.id/avatars/nadia.webp',
      campus: 'Universitas Padjadjaran',
      role: UserRole.MAHASISWA,
      xpPoints: 20,
      pointsBalance: 20,
      badgeId: BADGE_STARTER.id,
    },
  ];

  const places: InMemoryPlace[] = [
    {
      id: '20000000-0000-0000-0000-000000000201',
      slug: 'koffie-dago-detail',
      name: 'Koffie & Co. Workspace',
      category: PlaceCategory.NUGAS,
      address: 'Jl. Dago No. 112, Coblong, Kota Bandung',
      city: 'Dago, Bandung',
      latitude: -6.885,
      longitude: 107.614,
      coverImageUrl: 'https://cdn.pnongki.id/places/cover.webp',
      rating: 4.0,
      reviewCount: 1,
      priceRange: 'Rp 20.000 - Rp 45.000',
      openStatus: 'Buka 24 Jam',
      isPartner: true,
      partnershipStatus: PartnershipStatus.APPROVED,
      status: PlaceStatus.APPROVED,
      addedById: null,
      ownerId: null,
      createdAt: new Date('2026-12-01T10:00:00Z'),
      updatedAt: new Date('2026-12-01T10:00:00Z'),
      detail: {
        id: 'd-201',
        placeId: '20000000-0000-0000-0000-000000000201',
        description: 'Workspace nyaman dekat kampus ITB.',
        openingHours: {
          senin_jumat: '08:00 - 23:00',
          sabtu_minggu: '08:00 - 00:00',
        },
        facilities: ['WiFi 100 Mbps', 'Stopkontak Tiap Meja', 'Parkir Luas'],
        recommendedMenu: 'Caramel Latte',
        menus: [
          {
            id: 1,
            name: 'Caramel Latte',
            category: 'kopi',
            price: 'Rp 32.000',
            image: 'https://cdn.pnongki.id/menus/latte.webp',
          },
        ],
        menuImages: ['https://cdn.pnongki.id/menus/book-1.webp'],
        venuePhotos: ['https://cdn.pnongki.id/places/indoor-1.webp'],
        bookingUrl: 'https://wa.me/628111111111',
        contactPhone: '081111111111',
        instagram: '@koffiecodago',
      },
    },
  ];

  const ratings: InMemoryRating[] = [
    {
      id: '40000000-0000-0000-0000-000000000001',
      placeId: '20000000-0000-0000-0000-000000000201',
      userId: '30000000-0000-0000-0000-000000000012',
      score: 4,
      reviewText: 'Suasana tenang dan banyak stopkontak.',
      photoUrls: [],
      visitWith: null,
      facilityScore: null,
      atmosphereScore: null,
      valueScore: null,
      serviceScore: null,
      ownerReply: 'Terima kasih sudah berkunjung!',
      ownerRepliedAt: new Date('2026-12-02T09:00:00Z'),
      createdAt: new Date('2026-12-01T12:00:00Z'),
      updatedAt: new Date('2026-12-01T12:00:00Z'),
    },
  ];

  let failNextPlaceRatingUpdate = false;

  const findPlaceByWhere = (where: { id?: string; slug?: string }) =>
    places.find((p) =>
      where?.id ? p.id === where.id : p.slug === where?.slug,
    ) ?? null;

  const client = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    place: {
      findMany: vi.fn(async () =>
        places.map((p) => ({ ...p, detail: { ...p.detail } })),
      ),
      findUnique: vi.fn(async ({ where, include }: any) => {
        const found = findPlaceByWhere(where);
        if (!found) return null;
        return include?.detail
          ? { ...found, detail: { ...found.detail } }
          : { ...found };
      }),
      update: vi.fn(async ({ where, data }: any) => {
        if (failNextPlaceRatingUpdate) {
          failNextPlaceRatingUpdate = false;
          throw new Error('Simulated failure during rating aggregation update');
        }
        const idx = places.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error('Place not found');
        places[idx] = { ...places[idx], ...data, updatedAt: new Date() };
        return { ...places[idx] };
      }),
    },
    rating: {
      findMany: vi.fn(async ({ where }: any) =>
        ratings
          .filter((r) => r.placeId === where.placeId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((r) => ({
            ...r,
            user: users.find((u) => u.id === r.userId) ?? null,
          })),
      ),
      findUnique: vi.fn(async ({ where }: any) => {
        const key = where.placeId_userId;
        const found = ratings.find(
          (r) => r.placeId === key.placeId && r.userId === key.userId,
        );
        return found ? { ...found } : null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const now = new Date();
        const created: InMemoryRating = {
          id: randomUUID(),
          placeId: data.placeId,
          userId: data.userId,
          score: data.score,
          reviewText: data.reviewText,
          photoUrls: data.photoUrls ?? [],
          visitWith: data.visitWith ?? null,
          facilityScore: data.facilityScore ?? null,
          atmosphereScore: data.atmosphereScore ?? null,
          valueScore: data.valueScore ?? null,
          serviceScore: data.serviceScore ?? null,
          ownerReply: null,
          ownerRepliedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        ratings.push(created);
        return {
          ...created,
          user: users.find((u) => u.id === created.userId) ?? null,
        };
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const key = where.placeId_userId;
        const idx = ratings.findIndex(
          (r) => r.placeId === key.placeId && r.userId === key.userId,
        );
        if (idx === -1) throw new Error('Rating not found');
        ratings[idx] = {
          ...ratings[idx],
          ...data,
          updatedAt: new Date(),
        };
        return {
          ...ratings[idx],
          user: users.find((u) => u.id === ratings[idx].userId) ?? null,
        };
      }),
      delete: vi.fn(async ({ where }: any) => {
        const key = where.placeId_userId;
        const idx = ratings.findIndex(
          (r) => r.placeId === key.placeId && r.userId === key.userId,
        );
        if (idx === -1) throw new Error('Rating not found');
        const [removed] = ratings.splice(idx, 1);
        return removed;
      }),
      aggregate: vi.fn(async ({ where }: any) => {
        const matching = ratings.filter((r) => r.placeId === where.placeId);
        const count = matching.length;
        const avg =
          count > 0
            ? matching.reduce((sum, r) => sum + r.score, 0) / count
            : null;
        return {
          _avg: { score: avg },
          _count: { score: count },
        };
      }),
    },
    user: {
      findUnique: vi.fn(async ({ where }: any) => {
        const found = users.find((u) => u.id === where.id);
        return found ? { ...found } : null;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error('User not found');
        const current = { ...users[idx] };
        if (data.xpPoints?.increment) {
          current.xpPoints += data.xpPoints.increment;
        }
        if (data.pointsBalance?.increment) {
          current.pointsBalance += data.pointsBalance.increment;
        }
        if (data.badgeId !== undefined) {
          current.badgeId = data.badgeId;
        }
        users[idx] = current;
        return { ...current };
      }),
    },
    badge: {
      findFirst: vi.fn(async ({ where }: any) => {
        const maxMinXp = where?.minXp?.lte ?? Infinity;
        const eligible = badges
          .filter((b) => b.minXp <= maxMinXp)
          .sort((a, b) => b.minXp - a.minXp);
        return eligible[0] ? { ...eligible[0] } : null;
      }),
      findUnique: vi.fn(async ({ where }: any) => {
        const found = badges.find((b) => b.id === where.id);
        return found ? { ...found } : null;
      }),
    },
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const usersSnap = users.map((u) => ({ ...u }));
      const placesSnap = places.map((p) => ({
        ...p,
        detail: { ...p.detail },
      }));
      const ratingsSnap = ratings.map((r) => ({ ...r, photoUrls: [...r.photoUrls] }));
      try {
        return await fn(client);
      } catch (error) {
        users.splice(0, users.length, ...usersSnap);
        places.splice(0, places.length, ...placesSnap);
        ratings.splice(0, ratings.length, ...ratingsSnap);
        throw error;
      }
    },
  };

  return {
    client,
    getUser: (id: string) => users.find((u) => u.id === id),
    getPlace: (id: string) => places.find((p) => p.id === id),
    triggerNextPlaceUpdateFailure: () => {
      failNextPlaceRatingUpdate = true;
    },
  };
}

describe('Place Detail, Reviews & Gamification HTTP Boundary (e2e)', () => {
  let app: INestApplication<App>;
  let prismaState: ReturnType<typeof createStatefulPlacePrisma>;
  let tokenUserA: string;

  const placeId = '20000000-0000-0000-0000-000000000201';
  const userAId = '30000000-0000-0000-0000-000000000011';

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.JWT_ACCESS_SECRET = 'e2e-detail-access-secret-minimum-32-chars';
    process.env.JWT_REFRESH_SECRET = 'e2e-detail-refresh-secret-minimum-32-chars';

    prismaState = createStatefulPlacePrisma();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaState.client)
      .compile();

    app = moduleFixture.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();

    const jwtService = moduleFixture.get(JwtService);
    const configService = moduleFixture.get(ConfigService);
    tokenUserA = await jwtService.signAsync(
      {
        sub: userAId,
        email: 'reviewer-a@pnongki.id',
        role: UserRole.MAHASISWA,
        type: 'access',
      },
      {
        secret: resolveJwtSecret(configService, 'JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      },
    );
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('returns Prisma place detail by ID or slug with gallery, menu, opening hours, and 404 when missing', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/places/${placeId}?lat=-6.885&lng=107.614`)
      .expect(200);

    expect(res.body).toMatchObject({
      id: placeId,
      slug: 'koffie-dago-detail',
      name: 'Koffie & Co. Workspace',
      distanceKm: 0,
      venuePhotos: ['https://cdn.pnongki.id/places/indoor-1.webp'],
      menuImages: ['https://cdn.pnongki.id/menus/book-1.webp'],
      openingHours: {
        senin_jumat: '08:00 - 23:00',
        sabtu_minggu: '08:00 - 00:00',
      },
    });
    expect(res.body.menus).toHaveLength(1);

    await request(app.getHttpServer())
      .get('/api/places/koffie-dago-detail')
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/places/99999999-9999-9999-9999-999999999999')
      .expect(404);

    await request(app.getHttpServer())
      .get('/api/places/slug-tidak-ada')
      .expect(404);

    await request(app.getHttpServer())
      .get(`/api/places/${placeId}?lat=-6.885`)
      .expect(400);
  });

  it('returns place reviews ordered newest first and rejects unknown place with 404', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/places/${placeId}/reviews`)
      .expect(200);

    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      author: 'Nadia Larasati',
      score: 4,
      ownerReply: 'Terima kasih sudah berkunjung!',
    });

    await request(app.getHttpServer())
      .get('/api/places/99999999-9999-9999-9999-999999999999/reviews')
      .expect(404);
  });

  it('rejects unauthenticated and invalid review submissions (401 & 400)', async () => {
    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .send({ score: 5, reviewText: 'Tempat nugas mantap.' })
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ score: 0, reviewText: 'Skor di bawah batas.' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ score: 6, reviewText: 'Skor di atas batas.' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ score: 4.5, reviewText: 'Skor bukan bilangan bulat.' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ score: 5, reviewText: '<script>alert(1)</script>' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        userId: '30000000-0000-0000-0000-000000000012',
        score: 5,
        reviewText: 'Percobaan spoofing userId harus ditolak.',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        score: 5,
        reviewText: 'Skor aspek di luar rentang harus ditolak.',
        facilityScore: 6,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        score: 5,
        reviewText: 'Skor aspek di bawah 1 harus ditolak.',
        atmosphereScore: 0,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        score: 5,
        reviewText: 'Skor aspek desimal harus ditolak.',
        serviceScore: 3.5,
      })
      .expect(400);
  });

  it('atomically creates a review from JWT identity, awards +20 XP & Poin, upgrades badge, and recalculates place rating', async () => {
    const createRes = await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        score: 5,
        reviewText: '<script>x()</script><b>WiFi kencang</b> untuk nugas malam.',
        visitWith: 'Bareng Teman',
        facilityScore: 5,
        atmosphereScore: 4,
        valueScore: 5,
        serviceScore: 4,
        photoUrls: ['https://cdn.pnongki.id/reviews/raka-1.webp'],
      })
      .expect(201);

    expect(createRes.body.isUpdated).toBe(false);
    expect(createRes.body.review).toMatchObject({
      userId: userAId,
      author: 'Raka Pratama',
      score: 5,
      reviewText: 'WiFi kencang untuk nugas malam.',
      visitWith: 'Bareng Teman',
      facilityScore: 5,
      atmosphereScore: 4,
      valueScore: 5,
      serviceScore: 4,
      photoUrls: ['https://cdn.pnongki.id/reviews/raka-1.webp'],
    });
    expect(createRes.body.placeRating).toEqual({
      rating: 4.5,
      reviewCount: 2,
    });
    expect(createRes.body.gamification).toMatchObject({
      xpAwarded: 20,
      pointsAwarded: 20,
      xpPoints: 110,
      pointsBalance: 60,
      badgeId: BADGE_EXPLORER.id,
      badge: {
        id: BADGE_EXPLORER.id,
        name: 'Penjelajah',
      },
    });

    const userAfter = prismaState.getUser(userAId);
    expect(userAfter?.xpPoints).toBe(110);
    expect(userAfter?.pointsBalance).toBe(60);
    expect(userAfter?.badgeId).toBe(BADGE_EXPLORER.id);
    expect(prismaState.getPlace(placeId)?.rating).toBe(4.5);
  });

  it('updates existing review cleanly via PUT without duplicating XP/Poin and recalculates place rating', async () => {
    const updateRes = await request(app.getHttpServer())
      .put(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        score: 2,
        reviewText: 'Update review: agak ramai saat jam makan siang.',
        visitWith: 'Nugas Sendiri',
        facilityScore: 3,
        atmosphereScore: 2,
      })
      .expect(200);

    expect(updateRes.body.isUpdated).toBe(true);
    expect(updateRes.body.review).toMatchObject({
      userId: userAId,
      score: 2,
      reviewText: 'Update review: agak ramai saat jam makan siang.',
      visitWith: 'Nugas Sendiri',
      facilityScore: 3,
      atmosphereScore: 2,
      valueScore: 5,
      serviceScore: 4,
    });
    expect(updateRes.body.placeRating).toEqual({
      rating: 3,
      reviewCount: 2,
    });
    expect(updateRes.body.gamification).toMatchObject({
      xpAwarded: 0,
      pointsAwarded: 0,
      xpPoints: 110,
      pointsBalance: 60,
    });
  });

  it('deletes the authenticated user review, recalculates aggregate rating, and preserves transaction atomicity on failure', async () => {
    const delRes = await request(app.getHttpServer())
      .delete(`/api/places/${placeId}/reviews/me`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .expect(200);

    expect(delRes.body).toEqual({
      deleted: true,
      placeId,
      placeRating: {
        rating: 4,
        reviewCount: 1,
      },
    });

    await request(app.getHttpServer())
      .delete(`/api/places/${placeId}/reviews/me`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .expect(404);

    // Verify rollback when rating aggregation fails inside transaction
    const xpBefore = prismaState.getUser(userAId)?.xpPoints;
    const pointsBefore = prismaState.getUser(userAId)?.pointsBalance;
    prismaState.triggerNextPlaceUpdateFailure();

    await request(app.getHttpServer())
      .post(`/api/places/${placeId}/reviews`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        score: 5,
        reviewText: 'Harus rollback jika transaksi gagal.',
      })
      .expect(500);

    expect(prismaState.getUser(userAId)?.xpPoints).toBe(xpBefore);
    expect(prismaState.getUser(userAId)?.pointsBalance).toBe(pointsBefore);
    expect(prismaState.getPlace(placeId)?.reviewCount).toBe(1);
    expect(prismaState.getPlace(placeId)?.rating).toBe(4);
  });
});

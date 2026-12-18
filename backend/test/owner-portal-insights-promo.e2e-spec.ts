import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
  PromotionStatus,
  UserRole,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  GEMINI_CLIENT_ADAPTER,
  type GeminiClientPort,
} from '../src/ai/gemini.adapter.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { resolveJwtSecret } from '../src/auth/auth.types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

function createStatefulOwnerInsightPromoPrisma() {
  const ownerAId = '70000000-0000-0000-0000-000000000001';
  const ownerBId = '70000000-0000-0000-0000-000000000002';
  const mahasiswaId = '70000000-0000-0000-0000-000000000003';
  const adminId = '70000000-0000-0000-0000-000000000004';

  const placeAId = '80000000-0000-0000-0000-000000000001';
  const placeBId = '80000000-0000-0000-0000-000000000002';

  const users = [
    {
      id: ownerAId,
      email: 'owner-a@pnongki.id',
      fullName: 'Owner Koffie',
      avatarUrl: null,
      campus: 'Mitra Resmi Bandung',
      phoneNumber: '081200001111',
      role: UserRole.OWNER,
      xpPoints: 0,
      pointsBalance: 0,
      badgeId: null,
    },
    {
      id: ownerBId,
      email: 'owner-b@pnongki.id',
      fullName: 'Owner Teduh',
      avatarUrl: null,
      campus: 'Mitra Resmi Bandung',
      phoneNumber: '081200002222',
      role: UserRole.OWNER,
      xpPoints: 0,
      pointsBalance: 0,
      badgeId: null,
    },
    {
      id: mahasiswaId,
      email: 'mhs@pnongki.id',
      fullName: 'Nadia Mahasiswa',
      avatarUrl: null,
      campus: 'UNPAD',
      phoneNumber: '081344445555',
      role: UserRole.MAHASISWA,
      xpPoints: 100,
      pointsBalance: 100,
      badgeId: null,
    },
    {
      id: adminId,
      email: 'admin@pnongki.id',
      fullName: 'Admin Kurator',
      avatarUrl: null,
      campus: 'pNongki',
      phoneNumber: '081100009999',
      role: UserRole.ADMIN,
      xpPoints: 0,
      pointsBalance: 0,
      badgeId: null,
    },
  ];

  const baseNow = Date.now();
  const places: Array<Record<string, any>> = [
    {
      id: placeAId,
      slug: 'koffie-insight-a',
      name: 'Koffie Insight Studio',
      category: PlaceCategory.NUGAS,
      address: 'Jl. Dago No. 88, Bandung',
      city: 'Bandung',
      latitude: -6.885,
      longitude: 107.614,
      coverImageUrl: 'https://cdn.pnongki.id/places/a.webp',
      rating: 4.4,
      reviewCount: 35,
      priceRange: 'Rp 20.000 - Rp 45.000',
      openStatus: 'Buka 08:00 - 22:00',
      isPartner: true,
      partnershipStatus: PartnershipStatus.APPROVED,
      status: PlaceStatus.APPROVED,
      addedById: null,
      ownerId: ownerAId,
      aiInsightJson: null,
      aiInsightUpdatedAt: null,
      createdAt: new Date(baseNow - 86_400_000 * 10),
      updatedAt: new Date(baseNow),
      detail: null,
    },
    {
      id: placeBId,
      slug: 'teduh-empty-b',
      name: 'Teduh Lounge',
      category: PlaceCategory.NONGKRONG,
      address: 'Jl. Riau No. 12, Bandung',
      city: 'Bandung',
      latitude: -6.905,
      longitude: 107.618,
      coverImageUrl: 'https://cdn.pnongki.id/places/b.webp',
      rating: 0,
      reviewCount: 0,
      priceRange: 'Rp 25.000 - Rp 50.000',
      openStatus: 'Buka 10:00 - 23:00',
      isPartner: true,
      partnershipStatus: PartnershipStatus.APPROVED,
      status: PlaceStatus.APPROVED,
      addedById: null,
      ownerId: ownerBId,
      aiInsightJson: null,
      aiInsightUpdatedAt: null,
      createdAt: new Date(baseNow - 86_400_000 * 5),
      updatedAt: new Date(baseNow),
      detail: null,
    },
  ];

  // Seed 35 reviews for Place A (newest has index 34) to test take: 30 limit
  const ratings: Array<Record<string, any>> = Array.from({ length: 35 }, (_, idx) => {
    const ts = new Date(baseNow - (35 - idx) * 60_000);
    return {
      id: `90000000-0000-0000-0000-${String(idx + 1).padStart(12, '0')}`,
      placeId: placeAId,
      userId: `91000000-0000-0000-0000-${String(idx + 1).padStart(12, '0')}`,
      score: idx % 5 === 0 ? 3 : 5,
      reviewText: `Ulasan ke-${idx + 1}: WiFi kencang dan kopi enak, area stopkontak memadai.`,
      photoUrls: [],
      visitWith: 'Nugas',
      facilityScore: 5,
      atmosphereScore: 4,
      valueScore: 4,
      serviceScore: idx % 5 === 0 ? 3 : 5,
      ownerReply: null,
      ownerRepliedAt: null,
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const promotions: Array<Record<string, any>> = [];

  const attachReviewUser = (row: Record<string, any>) => ({
    ...row,
    user: users.find((u) => u.id === row.userId) ?? {
      id: row.userId,
      fullName: 'Mahasiswa Pengulas',
      avatarUrl: null,
      campus: 'ITB',
      role: UserRole.MAHASISWA,
    },
  });

  const client = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    place: {
      findUnique: vi.fn(async ({ where }: any) => {
        const found = places.find((p) =>
          where?.id ? p.id === where.id : p.slug === where?.slug,
        );
        return found ? { ...found } : null;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = places.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error('Place not found');
        places[idx] = {
          ...places[idx],
          ...data,
          updatedAt: new Date(),
        };
        return { ...places[idx] };
      }),
    },
    rating: {
      count: vi.fn(async ({ where }: any = {}) =>
        ratings.filter((r) => !where?.placeId || r.placeId === where.placeId).length,
      ),
      findMany: vi.fn(async ({ where, orderBy, take }: any = {}) => {
        let list = ratings.filter(
          (r) => !where?.placeId || r.placeId === where.placeId,
        );
        if (orderBy?.createdAt === 'desc') {
          list = [...list].sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );
        }
        if (typeof take === 'number') {
          list = list.slice(0, take);
        }
        return list.map(attachReviewUser);
      }),
      findFirst: vi.fn(async ({ where }: any = {}) => {
        const found = ratings.find(
          (r) =>
            (!where?.id || r.id === where.id) &&
            (!where?.placeId || r.placeId === where.placeId),
        );
        return found ? attachReviewUser(found) : null;
      }),
      findUnique: vi.fn(async ({ where }: any = {}) => {
        if (where?.placeId_userId) {
          const found = ratings.find(
            (r) =>
              r.placeId === where.placeId_userId.placeId &&
              r.userId === where.placeId_userId.userId,
          );
          return found ? attachReviewUser(found) : null;
        }
        return null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const ts = new Date();
        const created = {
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
          createdAt: ts,
          updatedAt: ts,
        };
        ratings.push(created);
        return attachReviewUser(created);
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = ratings.findIndex((r) => r.id === where.id);
        if (idx === -1) throw new Error('Rating not found');
        ratings[idx] = {
          ...ratings[idx],
          ...data,
          updatedAt: new Date(),
        };
        return attachReviewUser(ratings[idx]);
      }),
      aggregate: vi.fn(async ({ where }: any) => {
        const rows = ratings.filter((r) => r.placeId === where.placeId);
        const count = rows.length;
        const avg =
          count > 0
            ? rows.reduce((sum, r) => sum + Number(r.score || 0), 0) / count
            : 0;
        return { _avg: { score: avg }, _count: { _all: count } };
      }),
    },
    user: {
      findUnique: vi.fn(async ({ where }: any) => {
        return users.find((u) => u.id === where.id) ?? null;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error('User not found');
        const next = { ...users[idx] };
        if (data.xpPoints?.increment) next.xpPoints += data.xpPoints.increment;
        if (data.pointsBalance?.increment)
          next.pointsBalance += data.pointsBalance.increment;
        if (data.badgeId !== undefined) next.badgeId = data.badgeId;
        users[idx] = next;
        return next;
      }),
    },
    badge: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
      findUnique: vi.fn(async () => null),
    },
    promotion: {
      findMany: vi.fn(async ({ where }: any = {}) =>
        promotions
          .filter((p) => !where?.placeId || p.placeId === where.placeId)
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
      ),
      create: vi.fn(async ({ data }: any) => {
        const ts = new Date();
        const created = {
          id: randomUUID(),
          placeId: data.placeId,
          ownerId: data.ownerId,
          title: data.title,
          subtitle: data.subtitle ?? null,
          bannerUrl: data.bannerUrl,
          targetUrl: data.targetUrl ?? null,
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          status: data.status ?? PromotionStatus.PENDING,
          adminNotes: null,
          createdAt: ts,
          updatedAt: ts,
        };
        promotions.push(created);
        return created;
      }),
    },
    $transaction: vi.fn(async (callback: (tx: any) => Promise<any>) => {
      return await callback(client);
    }),
  };

  return {
    client,
    places,
    ratings,
    promotions,
    ids: { ownerAId, ownerBId, mahasiswaId, adminId, placeAId, placeBId },
  };
}

describe('Portal Owner: Review Reply, Promotions & AI Review Insight (e2e)', () => {
  let app: INestApplication<App>;
  let state: ReturnType<typeof createStatefulOwnerInsightPromoPrisma>;
  let ownerAToken: string;
  let ownerBToken: string;
  let mahasiswaToken: string;
  let adminToken: string;
  let geminiMock: GeminiClientPort;
  let geminiCallPrompts: string[] = [];

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.JWT_ACCESS_SECRET = 'e2e-owner-insight-promo-secret-32ch';
    process.env.JWT_REFRESH_SECRET = 'e2e-owner-insight-promo-refresh-32ch';

    state = createStatefulOwnerInsightPromoPrisma();

    geminiMock = {
      isConfigured: () => true,
      getModelName: () => 'gemini-3.5-flash-lite',
      generateStructuredJson: vi.fn(async ({ prompt }) => {
        geminiCallPrompts.push(prompt);
        return {
          overallSentiment: 'POSITIF',
          summary:
            'Mayoritas mahasiswa menyukai kualitas WiFi, kenyamanan meja nugas, dan rasa kopi.',
          strengths: ['Koneksi WiFi stabil', 'Stopkontak tersedia di tiap meja'],
          weaknesses: ['Antrean kasir agak padat pada jam sore'],
          actionItems: [
            'Tambah staf bar atau sistem pre-order saat pukul 15:00-18:00.',
            'Pertahankan kebersihan area indoor untuk pengunjung nugas.',
          ],
        } as any;
      }),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(state.client)
      .overrideProvider(GEMINI_CLIENT_ADAPTER)
      .useValue(geminiMock)
      .compile();

    app = moduleFixture.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();

    const jwtService = moduleFixture.get(JwtService);
    const configService = moduleFixture.get(ConfigService);
    const accessSecret = resolveJwtSecret(configService, 'JWT_ACCESS_SECRET');

    const signUserToken = (sub: string, email: string, role: UserRole) =>
      jwtService.signAsync(
        { sub, email, role, type: 'access' },
        { secret: accessSecret, expiresIn: '15m' },
      );

    ownerAToken = await signUserToken(
      state.ids.ownerAId,
      'owner-a@pnongki.id',
      UserRole.OWNER,
    );
    ownerBToken = await signUserToken(
      state.ids.ownerBId,
      'owner-b@pnongki.id',
      UserRole.OWNER,
    );
    mahasiswaToken = await signUserToken(
      state.ids.mahasiswaId,
      'mhs@pnongki.id',
      UserRole.MAHASISWA,
    );
    adminToken = await signUserToken(
      state.ids.adminId,
      'admin@pnongki.id',
      UserRole.ADMIN,
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows legitimate owner to create and update review replies, and blocks cross-owner access (403)', async () => {
    const targetReviewId = state.ratings[0].id;
    const replyUrl = `/api/places/${state.ids.placeAId}/reviews/${targetReviewId}/reply`;

    await request(app.getHttpServer())
      .patch(replyUrl)
      .send({ ownerReply: 'Terima kasih banyak' })
      .expect(401);

    await request(app.getHttpServer())
      .patch(replyUrl)
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .send({ ownerReply: 'Terima kasih banyak' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(replyUrl)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ ownerReply: 'Mencoba balas tempat lain' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(replyUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ ownerReply: 'ok' })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/places/${state.ids.placeBId}/reviews/${targetReviewId}/reply`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ ownerReply: 'Ulasan tempat A dari path B' })
      .expect(404);

    const createdReply = await request(app.getHttpServer())
      .patch(replyUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ ownerReply: 'Terima kasih! Stopkontak baru sudah kami pasang.' })
      .expect(200);

    expect(createdReply.body.ownerReply).toBe(
      'Terima kasih! Stopkontak baru sudah kami pasang.',
    );
    expect(createdReply.body.ownerRepliedAt).toBeTruthy();

    const updatedReply = await request(app.getHttpServer())
      .patch(replyUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        ownerReply: 'Terima kasih! Stopkontak & lampu baca baru sudah aktif.',
      })
      .expect(200);

    expect(updatedReply.body.ownerReply).toBe(
      'Terima kasih! Stopkontak & lampu baca baru sudah aktif.',
    );

    const publicReviews = await request(app.getHttpServer())
      .get(`/api/places/${state.ids.placeAId}/reviews`)
      .expect(200);
    const repliedRow = publicReviews.body.find(
      (r: any) => r.id === targetReviewId,
    );
    expect(repliedRow?.ownerReply).toBe(
      'Terima kasih! Stopkontak & lampu baca baru sudah aktif.',
    );
    expect(repliedRow?.ownerRepliedAt).toBeTruthy();

    // Admin fallback permission also works
    await request(app.getHttpServer())
      .patch(replyUrl)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ownerReply: 'Terima kasih atas masukan berharga untuk tempat mitra kami.',
      })
      .expect(200);
  });

  it('submits banner promotion with initial PENDING status, validates dates/URLs, lists owner history, and enforces 403', async () => {
    const promoUrl = `/api/places/${state.ids.placeAId}/promotions`;

    await request(app.getHttpServer())
      .post(promoUrl)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({
        title: 'Promo Bajakan',
        bannerUrl: 'https://cdn.pnongki.id/promotions/a.webp',
        startDate: '2026-12-20',
        endDate: '2026-12-30',
      })
      .expect(403);

    await request(app.getHttpServer())
      .get(promoUrl)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .expect(403);

    // Base64 banner image must be rejected
    await request(app.getHttpServer())
      .post(promoUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        title: 'Promo Base64',
        bannerUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
        startDate: '2026-12-20',
        endDate: '2026-12-30',
      })
      .expect(400);

    // endDate earlier than startDate must be rejected
    await request(app.getHttpServer())
      .post(promoUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        title: 'Promo Tanggal Terbalik',
        bannerUrl: 'https://cdn.pnongki.id/promotions/promo.webp',
        startDate: '2026-12-28',
        endDate: '2026-12-20',
      })
      .expect(400);

    const createdPromo = await request(app.getHttpServer())
      .post(promoUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        title: 'Diskon 20% Nugas Pagi',
        subtitle: 'Tunjukkan KTM sebelum pukul 11.00 WIB',
        bannerUrl: 'https://cdn.pnongki.id/promotions/promo-pagi.webp',
        targetUrl: 'https://instagram.com/koffiestudio',
        startDate: '2026-12-20',
        endDate: '2026-12-31',
      })
      .expect(201);

    expect(createdPromo.body.status).toBe(PromotionStatus.PENDING);
    expect(createdPromo.body.placeId).toBe(state.ids.placeAId);
    expect(createdPromo.body.ownerId).toBe(state.ids.ownerAId);
    expect(createdPromo.body.bannerUrl).toBe(
      'https://cdn.pnongki.id/promotions/promo-pagi.webp',
    );

    const historyRes = await request(app.getHttpServer())
      .get(promoUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .expect(200);

    expect(historyRes.body).toHaveLength(1);
    expect(historyRes.body[0].id).toBe(createdPromo.body.id);
    expect(historyRes.body[0].status).toBe(PromotionStatus.PENDING);
  });

  it('enforces AI Review Insight RBAC (403), reads max 30 reviews, caches in DB, honors cooldown, and invalidates on new review', async () => {
    const insightUrl = `/api/places/${state.ids.placeAId}/ai-insight`;

    await request(app.getHttpServer()).post(insightUrl).send({}).expect(401);

    await request(app.getHttpServer())
      .post(insightUrl)
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .send({})
      .expect(403);

    await request(app.getHttpServer())
      .post(insightUrl)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({})
      .expect(403);

    // 1. First generation calls Gemini once with max 30 newest reviews and persists cache to DB
    const firstRes = await request(app.getHttpServer())
      .post(insightUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({})
      .expect(200);

    expect(firstRes.body.overallSentiment).toBe('POSITIF');
    expect(firstRes.body.summary).toBeTruthy();
    expect(firstRes.body.strengths.length).toBeGreaterThan(0);
    expect(firstRes.body.weaknesses.length).toBeGreaterThan(0);
    expect(firstRes.body.actionItems.length).toBeGreaterThan(0);
    expect(firstRes.body.meta.source).toBe('gemini');
    expect(firstRes.body.meta.cached).toBe(false);
    expect(firstRes.body.meta.analyzedReviewCount).toBe(30);
    expect(firstRes.body.meta.totalReviews).toBe(35);
    expect(geminiMock.generateStructuredJson).toHaveBeenCalledTimes(1);

    const parsedPrompt = JSON.parse(geminiCallPrompts[0]);
    expect(parsedPrompt.reviews).toHaveLength(30);
    expect(parsedPrompt.reviews[0].text).toContain('Ulasan ke-35');

    // 2. Owner replies to a review -> must NOT invalidate AI visitor review cache
    await request(app.getHttpServer())
      .patch(
        `/api/places/${state.ids.placeAId}/reviews/${state.ratings[5].id}/reply`,
      )
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ ownerReply: 'Balasan owner tidak menambah ulasan baru' })
      .expect(200);

    // 3. Subsequent call returns DB cache without invoking Gemini
    const cachedRes = await request(app.getHttpServer())
      .post(insightUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({})
      .expect(200);

    expect(cachedRes.body.meta.cached).toBe(true);
    expect(cachedRes.body.meta.analyzedReviewCount).toBe(30);
    expect(geminiMock.generateStructuredJson).toHaveBeenCalledTimes(1);

    // 4. Immediate forceRefresh violates cooldown -> 429 Too Many Requests
    await request(app.getHttpServer())
      .post(insightUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ forceRefresh: true })
      .expect(429);
    expect(geminiMock.generateStructuredJson).toHaveBeenCalledTimes(1);

    // 5. New review arrives -> cache invalidates automatically without forceRefresh
    await request(app.getHttpServer())
      .post(`/api/places/${state.ids.placeAId}/reviews`)
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .send({
        score: 4,
        reviewText: 'Ulasan baru mahasiswa: kopi susu enak dan tempat nyaman.',
      })
      .expect(201);

    const invalidatedRes = await request(app.getHttpServer())
      .post(insightUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({})
      .expect(200);

    expect(invalidatedRes.body.meta.cached).toBe(false);
    expect(invalidatedRes.body.meta.totalReviews).toBe(36);
    expect(geminiMock.generateStructuredJson).toHaveBeenCalledTimes(2);

    // 6. After cooldown elapses, forceRefresh calls Gemini again
    state.places[0].aiInsightUpdatedAt = new Date(Date.now() - 120_000);
    const forcedRes = await request(app.getHttpServer())
      .post(insightUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ forceRefresh: true })
      .expect(200);

    expect(forcedRes.body.meta.cached).toBe(false);
    expect(geminiMock.generateStructuredJson).toHaveBeenCalledTimes(3);

    // 7. Place B with zero reviews returns empty fallback without invoking Gemini
    const emptyRes = await request(app.getHttpServer())
      .post(`/api/places/${state.ids.placeBId}/ai-insight`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({})
      .expect(200);

    expect(emptyRes.body.overallSentiment).toBe('NETRAL');
    expect(emptyRes.body.meta.analyzedReviewCount).toBe(0);
    expect(geminiMock.generateStructuredJson).toHaveBeenCalledTimes(3);
  });

  it('documents review reply, promotions, and ai-insight endpoints in Swagger OpenAPI spec', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(
      res.body.paths['/api/places/{id}/reviews/{reviewId}/reply']?.patch
        ?.security,
    ).toBeDefined();
    expect(
      res.body.paths['/api/places/{id}/promotions']?.get?.security,
    ).toBeDefined();
    expect(
      res.body.paths['/api/places/{id}/promotions']?.post?.security,
    ).toBeDefined();
    expect(
      res.body.paths['/api/places/{id}/ai-insight']?.post?.security,
    ).toBeDefined();
  });
});

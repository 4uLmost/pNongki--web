import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  BusinessClaimStatus,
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
  role: UserRole;
  xpPoints: number;
  pointsBalance: number;
  badgeId: string | null;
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
  detail: InMemoryPlaceDetail | null;
}

interface InMemoryPlaceDetail {
  id: string;
  placeId: string;
  description: string | null;
  openingHours: unknown;
  facilities: string[];
  recommendedMenu: string | null;
  menus: unknown;
  menuImages: string[];
  venuePhotos: string[];
  bookingUrl: string | null;
  contactPhone: string | null;
  instagram: string | null;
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

function createStatefulPlaceCrudPrisma() {
  const badges = [BADGE_STARTER, BADGE_EXPLORER];
  const users: InMemoryUser[] = [
    {
      id: '30000000-0000-0000-0000-000000000021',
      email: 'creator@pnongki.id',
      fullName: 'Dewo Pengaju',
      role: UserRole.MAHASISWA,
      xpPoints: 60,
      pointsBalance: 20,
      badgeId: BADGE_STARTER.id,
    },
    {
      id: '30000000-0000-0000-0000-000000000022',
      email: 'other@pnongki.id',
      fullName: 'Rina Lainnya',
      role: UserRole.MAHASISWA,
      xpPoints: 10,
      pointsBalance: 10,
      badgeId: BADGE_STARTER.id,
    },
    {
      id: '30000000-0000-0000-0000-000000000023',
      email: 'admin@pnongki.id',
      fullName: 'Admin Kurator',
      role: UserRole.ADMIN,
      xpPoints: 200,
      pointsBalance: 0,
      badgeId: BADGE_EXPLORER.id,
    },
    {
      id: '30000000-0000-0000-0000-000000000024',
      email: 'superadmin@pnongki.id',
      fullName: 'Super Admin',
      role: UserRole.SUPER_ADMIN,
      xpPoints: 500,
      pointsBalance: 0,
      badgeId: BADGE_EXPLORER.id,
    },
  ];

  const places: InMemoryPlace[] = [];
  const details: InMemoryPlaceDetail[] = [];
  const businessClaims: InMemoryBusinessClaim[] = [];
  const notifications: InMemoryNotification[] = [];

  const attachDetail = (place: InMemoryPlace) => ({
    ...place,
    detail:
      place.detail ?? details.find((d) => d.placeId === place.id) ?? null,
  });

  const client = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    place: {
      findMany: vi.fn(async ({ where }: any = {}) => {
        return places
          .filter((p) => {
            if (where?.status && p.status !== where.status) return false;
            if (where?.OR) {
              const matchesOr = where.OR.some(
                (cond: any) =>
                  (cond.ownerId && p.ownerId === cond.ownerId) ||
                  (cond.addedById && p.addedById === cond.addedById),
              );
              if (!matchesOr) return false;
            }
            if (where?.addedById && p.addedById !== where.addedById) return false;
            return true;
          })
          .map(attachDetail);
      }),
      findUnique: vi.fn(async ({ where, include }: any) => {
        const found = places.find((p) =>
          where?.id ? p.id === where.id : p.slug === where?.slug,
        );
        if (!found) return null;
        return include?.detail ? attachDetail(found) : { ...found };
      }),
      create: vi.fn(async ({ data }: any) => {
        const now = new Date();
        const created: InMemoryPlace = {
          id: randomUUID(),
          slug: data.slug,
          name: data.name,
          category: data.category,
          address: data.address,
          city: data.city,
          latitude: data.latitude,
          longitude: data.longitude,
          coverImageUrl: data.coverImageUrl ?? null,
          rating: 0,
          reviewCount: 0,
          priceRange: data.priceRange ?? null,
          openStatus: data.openStatus ?? null,
          isPartner: Boolean(data.isPartner),
          partnershipStatus: data.partnershipStatus ?? PartnershipStatus.NONE,
          status: data.status ?? PlaceStatus.PENDING,
          addedById: data.addedById ?? null,
          ownerId: data.ownerId ?? null,
          createdAt: now,
          updatedAt: now,
          detail: null,
        };
        places.push(created);
        return { ...created };
      }),
      delete: vi.fn(async ({ where }: any) => {
        const idx = places.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error('Place not found');
        const [removed] = places.splice(idx, 1);
        for (let i = details.length - 1; i >= 0; i -= 1) {
          if (details[i].placeId === removed.id) {
            details.splice(i, 1);
          }
        }
        return removed;
      }),
      count: vi.fn(async ({ where }: any = {}) => {
        return places.filter((p) => {
          if (where?.OR) {
            const matchesOwner = where.OR.some(
              (cond: any) =>
                (cond.addedById && p.addedById === cond.addedById) ||
                (cond.ownerId && p.ownerId === cond.ownerId),
            );
            if (!matchesOwner) return false;
          }
          if (where?.AND?.OR) {
            const matchesPartner = where.AND.OR.some((cond: any) => {
              if (cond.isPartner !== undefined) return p.isPartner === cond.isPartner;
              if (cond.partnershipStatus?.in) {
                return cond.partnershipStatus.in.includes(p.partnershipStatus);
              }
              return false;
            });
            if (!matchesPartner) return false;
          }
          return true;
        }).length;
      }),
    },
    placeDetail: {
      create: vi.fn(async ({ data }: any) => {
        const created: InMemoryPlaceDetail = {
          id: randomUUID(),
          placeId: data.placeId,
          description: data.description ?? null,
          openingHours: data.openingHours ?? {},
          facilities: data.facilities ?? [],
          recommendedMenu: data.recommendedMenu ?? null,
          menus: data.menus ?? [],
          menuImages: data.menuImages ?? [],
          venuePhotos: data.venuePhotos ?? [],
          bookingUrl: data.bookingUrl ?? null,
          contactPhone: data.contactPhone ?? null,
          instagram: data.instagram ?? null,
        };
        details.push(created);
        const ownerPlace = places.find((p) => p.id === data.placeId);
        if (ownerPlace) {
          ownerPlace.detail = created;
        }
        return { ...created };
      }),
    },
    businessClaim: {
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
      findMany: vi.fn(async ({ where }: any = {}) =>
        businessClaims.filter((c) => c.placeId === where?.placeId),
      ),
      deleteMany: vi.fn(async ({ where }: any = {}) => {
        let count = 0;
        for (let i = businessClaims.length - 1; i >= 0; i -= 1) {
          if (businessClaims[i].placeId === where?.placeId) {
            businessClaims.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      }),
      count: vi.fn(async ({ where }: any = {}) =>
        businessClaims.filter((c) => {
          if (where?.userId && c.userId !== where.userId) return false;
          if (where?.status?.in && !where.status.in.includes(c.status)) return false;
          return true;
        }).length,
      ),
    },
    user: {
      findUnique: vi.fn(async ({ where }: any) => {
        const found = users.find((u) => u.id === where.id);
        return found ? { ...found } : null;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error('User not found');
        const next = { ...users[idx] };
        if (typeof data.xpPoints?.increment === 'number') {
          next.xpPoints += data.xpPoints.increment;
        }
        if (typeof data.pointsBalance?.increment === 'number') {
          next.pointsBalance += data.pointsBalance.increment;
        }
        if (data.badgeId !== undefined) {
          next.badgeId = data.badgeId;
        }
        if (data.role !== undefined) {
          next.role = data.role;
        }
        users[idx] = next;
        return { ...next };
      }),
    },
    badge: {
      findFirst: vi.fn(async ({ where }: any) => {
        const maxMinXp = where?.minXp?.lte ?? 0;
        const matched = [...badges]
          .filter((b) => b.minXp <= maxMinXp)
          .sort((a, b) => b.minXp - a.minXp);
        return matched[0] ? { ...matched[0] } : null;
      }),
      findUnique: vi.fn(async ({ where }: any) => {
        const found = badges.find((b) => b.id === where.id);
        return found ? { ...found } : null;
      }),
    },
    notification: {
      create: vi.fn(async ({ data }: any) => {
        const created: InMemoryNotification = {
          id: randomUUID(),
          userId: data.userId,
          title: data.title,
          message: data.message,
          type: data.type ?? 'info',
          isRead: Boolean(data.isRead),
          targetUrl: data.targetUrl ?? null,
          createdAt: new Date(),
        };
        notifications.push(created);
        return { ...created };
      }),
      findMany: vi.fn(async ({ where }: any = {}) =>
        notifications.filter((n) => !where?.userId || n.userId === where.userId),
      ),
    },
    $transaction: vi.fn(async (callback: (tx: any) => Promise<any>) => {
      return await callback(client);
    }),
  };

  return {
    client,
    users,
    places,
    details,
    businessClaims,
    notifications,
  };
}

describe('Places Create (+50 XP) & Delete Authorization HTTP Boundary (e2e)', () => {
  let app: INestApplication<App>;
  let prismaState: ReturnType<typeof createStatefulPlaceCrudPrisma>;
  let creatorToken: string;
  let otherToken: string;
  let adminToken: string;
  let superAdminToken: string;

  const creatorId = '30000000-0000-0000-0000-000000000021';
  const otherId = '30000000-0000-0000-0000-000000000022';
  const adminId = '30000000-0000-0000-0000-000000000023';
  const superAdminId = '30000000-0000-0000-0000-000000000024';

  const validPayload = {
    name: 'Kopi Siliwangi Workspace',
    category: 'nugas',
    address: 'Jl. Siliwangi No. 22, Coblong, Kota Bandung',
    city: 'Coblong, Kota Bandung',
    latitude: -6.88321,
    longitude: 107.61142,
    coverImageUrl: 'https://cdn.pnongki.id/places/siliwangi-cover.webp',
    priceRange: 'Rp 20.000 - Rp 45.000',
    openStatus: 'Buka 08:00 - 22:00',
    description: 'Ruang nugas nyaman dengan WiFi cepat.',
    facilities: ['Wi-Fi Kencang (> 50 Mbps)', 'Stopkontak di Banyak Meja'],
    openingHours: {
      is24Hours: false,
      mode: 'everyday',
      weekday: '08:00 - 22:00',
      weekend: '08:00 - 22:00',
    },
    recommendedMenu: 'Kopi Susu Arena',
    menus: [
      {
        id: 'm-1',
        name: 'Kopi Susu Arena',
        price: 'Rp 24.000',
        category: 'kopi',
        image: 'https://cdn.pnongki.id/menus/kopi-arena.webp',
        desc: 'Menu andalan',
      },
    ],
    menuImages: ['https://cdn.pnongki.id/menus/book-arena.webp'],
    venuePhotos: [
      'https://cdn.pnongki.id/places/siliwangi-cover.webp',
      'https://cdn.pnongki.id/places/siliwangi-outdoor.webp',
    ],
    contactPhone: '0812-2222-3333',
    instagram: '@kopisiliwangi',
  };

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.JWT_ACCESS_SECRET = 'e2e-create-place-access-secret-min-32-ch';
    process.env.JWT_REFRESH_SECRET = 'e2e-create-place-refresh-secret-min-32-ch';

    prismaState = createStatefulPlaceCrudPrisma();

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
    const accessSecret = resolveJwtSecret(configService, 'JWT_ACCESS_SECRET');

    const signUserToken = (sub: string, email: string, role: UserRole) =>
      jwtService.signAsync(
        { sub, email, role, type: 'access' },
        { secret: accessSecret, expiresIn: '15m' },
      );

    creatorToken = await signUserToken(
      creatorId,
      'creator@pnongki.id',
      UserRole.MAHASISWA,
    );
    otherToken = await signUserToken(
      otherId,
      'other@pnongki.id',
      UserRole.MAHASISWA,
    );
    adminToken = await signUserToken(
      adminId,
      'admin@pnongki.id',
      UserRole.ADMIN,
    );
    superAdminToken = await signUserToken(
      superAdminId,
      'superadmin@pnongki.id',
      UserRole.SUPER_ADMIN,
    );
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('rejects unauthenticated POST /api/places with 401', async () => {
    await request(app.getHttpServer())
      .post('/api/places')
      .send(validPayload)
      .expect(401);
  });

  it('rejects invalid CreatePlaceDto payloads, Base64 images, and spoofed fields with 400', async () => {
    // Name too short
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({ ...validPayload, name: 'AB' })
      .expect(400);

    // Invalid category
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({ ...validPayload, category: 'diskotik' })
      .expect(400);

    // Out of bounds latitude
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({ ...validPayload, latitude: 120 })
      .expect(400);

    // Out of bounds longitude
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({ ...validPayload, longitude: -195 })
      .expect(400);

    // Base64 in coverImageUrl
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({
        ...validPayload,
        coverImageUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
      })
      .expect(400);

    // Base64 in venuePhotos
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({
        ...validPayload,
        venuePhotos: ['data:image/jpeg;base64,/9j/4AAQSkZJRg=='],
      })
      .expect(400);

    // Base64 in menuImages
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({
        ...validPayload,
        menuImages: ['data:image/webp;base64,UklGRh4AAABXRUJQ'],
      })
      .expect(400);

    // Base64 in menus[].image
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({
        ...validPayload,
        menus: [
          {
            name: 'Menu Base64',
            price: 'Rp 15.000',
            image: 'data:image/png;base64,AAAA',
          },
        ],
      })
      .expect(400);

    // Spoofed status (forbidNonWhitelisted)
    await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({ ...validPayload, status: 'APPROVED' })
      .expect(400);
  });

  it('creates PENDING place with PlaceDetail, +50 XP/Points, badge upgrade, Notification, and hides it from public Explore', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send(validPayload)
      .expect(201);

    expect(res.body.status).toBe('pending');
    expect(res.body.isPartner).toBe(false);
    expect(res.body.addedById).toBe(creatorId);
    expect(res.body.category).toBe('nugas');
    expect(res.body.coverImageUrl).toBe(validPayload.coverImageUrl);
    expect(res.body.venuePhotos).toEqual(validPayload.venuePhotos);
    expect(res.body.menuImages).toEqual(validPayload.menuImages);
    expect(res.body.menus).toHaveLength(1);
    expect(res.body.gamification).toMatchObject({
      xpAwarded: 50,
      pointsAwarded: 50,
      xpPoints: 110,
      pointsBalance: 70,
      badgeId: BADGE_EXPLORER.id,
    });
    expect(res.body.gamification.badge?.name).toBe('Penjelajah');
    expect(res.body.notification).toMatchObject({
      title: expect.stringContaining('+50 XP'),
      type: 'place_submission',
    });

    // Verify Prisma records created atomically
    expect(prismaState.places).toHaveLength(1);
    expect(prismaState.places[0].status).toBe(PlaceStatus.PENDING);
    expect(prismaState.details).toHaveLength(1);
    expect(prismaState.notifications).toHaveLength(1);
    expect(prismaState.notifications[0].userId).toBe(creatorId);

    // PENDING place must stay hidden from public GET /api/places
    const publicExplore = await request(app.getHttpServer())
      .get('/api/places?limit=20')
      .expect(200);
    expect(publicExplore.body.data).toHaveLength(0);

    // Visible under creator's GET /api/places/my
    const myPlacesRes = await request(app.getHttpServer())
      .get(`/api/places/my?userId=${creatorId}`)
      .expect(200);
    expect(myPlacesRes.body).toHaveLength(1);
    expect(myPlacesRes.body[0].id).toBe(res.body.id);
  });

  it('creates PENDING place & PENDING BusinessClaim when requestPartnership is true', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({
        ...validPayload,
        name: 'Mitra Kopi Braga',
        category: 'nongkrong',
        requestPartnership: true,
        picName: 'Rina Lainnya',
        picRole: 'Owner / Pemilik Usaha',
        picEmail: 'partner@kopibraga.id',
        legalDoc: 'NIB-998877',
        proofUrl: 'https://drive.google.com/drive/folders/sample',
        partnershipServices: 'table_reservation, verified_badge',
        partnershipNotes: 'Siap visitasi.',
      })
      .expect(201);

    expect(res.body.status).toBe('pending');
    expect(res.body.isPartner).toBe(false);
    expect(res.body.partnershipStatus).toBe('pending');
    expect(prismaState.businessClaims).toHaveLength(1);
    expect(prismaState.businessClaims[0].status).toBe(
      BusinessClaimStatus.PENDING,
    );
    expect(prismaState.businessClaims[0].placeId).toBe(res.body.id);
  });

  it('enforces delete authorization: 401 unauthenticated, 404 missing, 403 non-owner, 200 creator/ADMIN/SUPER_ADMIN', async () => {
    const targetPlaceByCreator = prismaState.places.find(
      (p) => p.addedById === creatorId,
    )!;
    expect(targetPlaceByCreator).toBeDefined();

    // Unauthenticated DELETE -> 401
    await request(app.getHttpServer())
      .delete(`/api/places/${targetPlaceByCreator.id}`)
      .expect(401);

    // Missing place -> 404
    await request(app.getHttpServer())
      .delete('/api/places/99999999-9999-9999-9999-999999999999')
      .set('Authorization', `Bearer ${creatorToken}`)
      .expect(404);

    // Another regular user -> 403
    await request(app.getHttpServer())
      .delete(`/api/places/${targetPlaceByCreator.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    // Original creator -> 200
    const deleteByCreator = await request(app.getHttpServer())
      .delete(`/api/places/${targetPlaceByCreator.id}`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .expect(200);
    expect(deleteByCreator.body).toMatchObject({
      deleted: true,
      success: true,
      placeId: targetPlaceByCreator.id,
    });

    // Create 2 more places to verify ADMIN and SUPER_ADMIN deletion of another user's place
    const placeForAdminRes = await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({ ...validPayload, name: 'Spot Untuk Hapus Admin' })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/api/places/${placeForAdminRes.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const placeForSuperAdminRes = await request(app.getHttpServer())
      .post('/api/places')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ ...validPayload, name: 'Spot Untuk Hapus SuperAdmin' })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/api/places/${placeForSuperAdminRes.body.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    // BusinessClaim cascade cleanup when partner-requested place is deleted
    const partnerPlace = prismaState.places.find(
      (p) => p.addedById === otherId,
    )!;
    await request(app.getHttpServer())
      .delete(`/api/places/${partnerPlace.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(200);
    expect(prismaState.businessClaims).toHaveLength(0);
  });

  it('documents POST /api/places and DELETE /api/places/{id} in Swagger OpenAPI spec', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(res.body.paths['/api/places']?.post?.security).toBeDefined();
    expect(res.body.paths['/api/places/{id}']?.delete?.security).toBeDefined();
  });
});

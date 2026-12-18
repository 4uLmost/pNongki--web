import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
  ReservationStatus,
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
  campus: string;
  phoneNumber: string | null;
  role: UserRole;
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
  detail: InMemoryPlaceDetail | null;
}

interface InMemoryReservation {
  id: string;
  placeId: string;
  userId: string | null;
  guestName: string;
  campus: string | null;
  phone: string;
  reservationDate: string;
  reservationTime: string;
  guestsCount: number;
  needs: string | null;
  status: ReservationStatus;
  createdAt: Date;
  updatedAt: Date;
}

function createStatefulOwnerPortalPrisma() {
  const ownerAId = '40000000-0000-0000-0000-000000000001';
  const ownerBId = '40000000-0000-0000-0000-000000000002';
  const mahasiswaId = '40000000-0000-0000-0000-000000000003';
  const adminId = '40000000-0000-0000-0000-000000000004';

  const placeAId = '50000000-0000-0000-0000-000000000001';
  const placeBId = '50000000-0000-0000-0000-000000000002';

  const users: InMemoryUser[] = [
    {
      id: ownerAId,
      email: 'owner-a@pnongki.id',
      fullName: 'Owner Koffie Dago',
      campus: 'Mitra Resmi Bandung',
      phoneNumber: '081200001111',
      role: UserRole.OWNER,
    },
    {
      id: ownerBId,
      email: 'owner-b@pnongki.id',
      fullName: 'Owner Ruang Teduh',
      campus: 'Mitra Resmi Bandung',
      phoneNumber: '081200002222',
      role: UserRole.OWNER,
    },
    {
      id: mahasiswaId,
      email: 'mahasiswa@pnongki.id',
      fullName: 'Raka Mahasiswa',
      campus: 'Institut Teknologi Bandung',
      phoneNumber: '081355556666',
      role: UserRole.MAHASISWA,
    },
    {
      id: adminId,
      email: 'admin@admin.pnongki',
      fullName: 'Admin Kurator',
      campus: 'pNongki Team',
      phoneNumber: '081100009999',
      role: UserRole.ADMIN,
    },
  ];

  const now = new Date();
  const details: InMemoryPlaceDetail[] = [
    {
      id: '60000000-0000-0000-0000-000000000001',
      placeId: placeAId,
      description: 'Kafe awal untuk nugas di Dago.',
      openingHours: {
        is24Hours: false,
        mode: 'everyday',
        weekday: '08:00 - 22:00',
        weekend: '08:00 - 22:00',
      },
      facilities: ['WiFi'],
      recommendedMenu: 'Kopi Susu Gula Aren',
      menus: [
        {
          id: 'menu-initial-1',
          name: 'Kopi Susu Gula Aren',
          price: 'Rp 20.000',
          category: 'kopi',
          image: 'https://cdn.pnongki.id/menus/initial.webp',
          desc: 'Signature menu awal',
          isRecommended: true,
          tag: 'Rekomendasi',
          tagType: 'primary',
        },
      ],
      menuImages: ['https://cdn.pnongki.id/menus/book-initial.webp'],
      venuePhotos: ['https://cdn.pnongki.id/places/initial-cover.webp'],
      bookingUrl: 'https://wa.me/6281200001111',
      contactPhone: '081200001111',
      instagram: '@koffiedago',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: '60000000-0000-0000-0000-000000000002',
      placeId: placeBId,
      description: 'Spot lain milik Owner B.',
      openingHours: { is24Hours: false, weekday: '09:00 - 23:00' },
      facilities: ['WiFi'],
      recommendedMenu: 'Matcha Latte',
      menus: [],
      menuImages: [],
      venuePhotos: ['https://cdn.pnongki.id/places/place-b.webp'],
      bookingUrl: null,
      contactPhone: '081200002222',
      instagram: '@ruangteduh',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const places: InMemoryPlace[] = [
    {
      id: placeAId,
      slug: 'koffie-dago-owner-a',
      name: 'Koffie Dago Workspace',
      category: PlaceCategory.NUGAS,
      address: 'Jl. Ir. H. Juanda No. 112, Coblong, Bandung',
      city: 'Coblong, Kota Bandung',
      latitude: -6.885,
      longitude: 107.614,
      coverImageUrl: 'https://cdn.pnongki.id/places/initial-cover.webp',
      rating: 4.8,
      reviewCount: 12,
      priceRange: 'Rp 20.000 - Rp 45.000',
      openStatus: 'Buka 08:00 - 22:00',
      isPartner: true,
      partnershipStatus: PartnershipStatus.APPROVED,
      status: PlaceStatus.APPROVED,
      addedById: null,
      ownerId: ownerAId,
      createdAt: now,
      updatedAt: now,
      detail: details[0],
    },
    {
      id: placeBId,
      slug: 'ruang-teduh-owner-b',
      name: 'Ruang Teduh Cafe',
      category: PlaceCategory.NONGKRONG,
      address: 'Jl. Dipatiukur No. 48, Bandung',
      city: 'Coblong, Kota Bandung',
      latitude: -6.892,
      longitude: 107.6185,
      coverImageUrl: 'https://cdn.pnongki.id/places/place-b.webp',
      rating: 4.6,
      reviewCount: 8,
      priceRange: 'Rp 18.000 - Rp 40.000',
      openStatus: 'Buka 09:00 - 23:00',
      isPartner: true,
      partnershipStatus: PartnershipStatus.APPROVED,
      status: PlaceStatus.APPROVED,
      addedById: null,
      ownerId: ownerBId,
      createdAt: now,
      updatedAt: now,
      detail: details[1],
    },
  ];

  const reservations: InMemoryReservation[] = [];

  const attachDetail = (place: InMemoryPlace) => ({
    ...place,
    detail:
      place.detail ?? details.find((d) => d.placeId === place.id) ?? null,
  });

  const attachReservationUser = (res: InMemoryReservation) => ({
    ...res,
    user: users.find((u) => u.id === res.userId) ?? null,
  });

  const client = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    place: {
      findMany: vi.fn(async ({ where }: any = {}) =>
        places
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
            return true;
          })
          .map(attachDetail),
      ),
      findUnique: vi.fn(async ({ where, include }: any) => {
        const found = places.find((p) =>
          where?.id ? p.id === where.id : p.slug === where?.slug,
        );
        if (!found) return null;
        return include?.detail ? attachDetail(found) : { ...found };
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = places.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error('Place not found');
        const next: InMemoryPlace = {
          ...places[idx],
          ...data,
          updatedAt: new Date(),
        };
        places[idx] = next;
        return attachDetail(next);
      }),
    },
    placeDetail: {
      upsert: vi.fn(async ({ where, update, create }: any) => {
        const idx = details.findIndex((d) => d.placeId === where.placeId);
        if (idx !== -1) {
          const next = {
            ...details[idx],
            ...update,
            updatedAt: new Date(),
          };
          details[idx] = next;
          const parentPlace = places.find((p) => p.id === where.placeId);
          if (parentPlace) parentPlace.detail = next;
          return { ...next };
        }
        const created: InMemoryPlaceDetail = {
          id: randomUUID(),
          placeId: create.placeId,
          description: create.description ?? null,
          openingHours: create.openingHours ?? {},
          facilities: create.facilities ?? [],
          recommendedMenu: create.recommendedMenu ?? null,
          menus: create.menus ?? [],
          menuImages: create.menuImages ?? [],
          venuePhotos: create.venuePhotos ?? [],
          bookingUrl: create.bookingUrl ?? null,
          contactPhone: create.contactPhone ?? null,
          instagram: create.instagram ?? null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        details.push(created);
        const parentPlace = places.find((p) => p.id === where.placeId);
        if (parentPlace) parentPlace.detail = created;
        return { ...created };
      }),
    },
    user: {
      findUnique: vi.fn(async ({ where }: any) => {
        const found = users.find((u) => u.id === where.id);
        return found ? { ...found } : null;
      }),
    },
    reservation: {
      findMany: vi.fn(async ({ where }: any = {}) =>
        reservations
          .filter((r) => {
            if (where?.placeId && r.placeId !== where.placeId) return false;
            if (where?.status && r.status !== where.status) return false;
            if (where?.reservationDate && r.reservationDate !== where.reservationDate) {
              return false;
            }
            return true;
          })
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map(attachReservationUser),
      ),
      findFirst: vi.fn(async ({ where }: any = {}) => {
        const found = reservations.find(
          (r) =>
            (!where?.id || r.id === where.id) &&
            (!where?.placeId || r.placeId === where.placeId),
        );
        return found ? attachReservationUser(found) : null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const ts = new Date();
        const created: InMemoryReservation = {
          id: randomUUID(),
          placeId: data.placeId,
          userId: data.userId ?? null,
          guestName: data.guestName,
          campus: data.campus ?? null,
          phone: data.phone ?? '-',
          reservationDate: data.reservationDate,
          reservationTime: data.reservationTime,
          guestsCount: Number(data.guestsCount),
          needs: data.needs ?? null,
          status: data.status ?? ReservationStatus.CONFIRMED,
          createdAt: ts,
          updatedAt: ts,
        };
        reservations.push(created);
        return attachReservationUser(created);
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = reservations.findIndex((r) => r.id === where.id);
        if (idx === -1) throw new Error('Reservation not found');
        const next: InMemoryReservation = {
          ...reservations[idx],
          ...data,
          updatedAt: new Date(),
        };
        reservations[idx] = next;
        return attachReservationUser(next);
      }),
    },
    $transaction: vi.fn(async (callback: (tx: any) => Promise<any>) => {
      return await callback(client);
    }),
  };

  return {
    client,
    ids: {
      ownerAId,
      ownerBId,
      mahasiswaId,
      adminId,
      placeAId,
      placeBId,
    },
    places,
    details,
    reservations,
  };
}

describe('Portal Owner HTTP Boundary (e2e)', () => {
  let app: INestApplication<App>;
  let state: ReturnType<typeof createStatefulOwnerPortalPrisma>;
  let ownerAToken: string;
  let ownerBToken: string;
  let mahasiswaToken: string;
  let adminToken: string;

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.JWT_ACCESS_SECRET = 'e2e-owner-portal-access-secret-min-32ch';
    process.env.JWT_REFRESH_SECRET = 'e2e-owner-portal-refresh-secret-min-32ch';

    state = createStatefulOwnerPortalPrisma();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(state.client)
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
      'mahasiswa@pnongki.id',
      UserRole.MAHASISWA,
    );
    adminToken = await signUserToken(
      state.ids.adminId,
      'admin@admin.pnongki',
      UserRole.ADMIN,
    );
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('returns owner places via GET /api/places/my even when addedById is null', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/places/my')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(state.ids.placeAId);
    expect(res.body[0].ownerId).toBe(state.ids.ownerAId);
  });

  it('enforces auth/RBAC/ownership and validates PUT /api/places/:id payloads', async () => {
    const placeUrl = `/api/places/${state.ids.placeAId}`;

    // 401 without token
    await request(app.getHttpServer())
      .put(placeUrl)
      .send({ name: 'Tanpa Token' })
      .expect(401);

    // 403 for MAHASISWA role
    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .send({ name: 'Mahasiswa Mengubah' })
      .expect(403);

    // 403 for OWNER of another place
    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ name: 'Owner B Mencuri Akses' })
      .expect(403);

    // 404 for unknown place
    await request(app.getHttpServer())
      .put('/api/places/99999999-9999-9999-9999-999999999999')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ name: 'Tempat Tidak Ada' })
      .expect(404);

    // 400 when sending Base64 media instead of Cloudflare R2 URL
    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        venuePhotos: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='],
      })
      .expect(400);

    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        menus: [
          {
            name: 'Kopi Invalid',
            price: 'Rp 15.000',
            image: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
          },
        ],
      })
      .expect(400);

    // 400 when latitude sent without longitude or out of bounds
    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ latitude: -6.89 })
      .expect(400);

    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ latitude: 95, longitude: 107.61 })
      .expect(400);

    // 400 when attempting to spoof admin-managed fields
    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ isPartner: true })
      .expect(400);
  });

  it('allows verified owner to update business profile, coordinates, gallery, opening hours, and CRUD menus (200)', async () => {
    const placeUrl = `/api/places/${state.ids.placeAId}`;

    const profilePayload = {
      name: 'Koffie Dago Workspace & Roastery',
      category: 'nongkrong',
      priceRange: 'Rp 22.000 - Rp 55.000',
      description:
        'Workspace & cafe dengan dua lantai indoor-outdoor dan listrik stabil.',
      address: 'Jl. Ir. H. Juanda No. 114, Coblong, Kota Bandung',
      city: 'Coblong, Kota Bandung',
      latitude: -6.88421,
      longitude: 107.61389,
      openStatus: 'Buka 07:00 - 23:00',
      openingHours: {
        is24Hours: false,
        mode: 'custom-days',
        weekday: '07:00 - 23:00',
        weekend: '08:00 - 23:30',
        days: {
          senin: '07:00 - 23:00',
          selasa: '07:00 - 23:00',
          rabu: '07:00 - 23:00',
          kamis: '07:00 - 23:00',
          jumat: '07:00 - 23:30',
          sabtu: '08:00 - 23:30',
          minggu: 'Tutup',
        },
      },
      facilities: [
        'WiFi 150 Mbps',
        'Stopkontak di Banyak Meja',
        'Musholla Bersih & Terawat',
      ],
      contactPhone: '0812-3456-7890',
      instagram: '@koffiedago.bdg',
      bookingUrl: 'https://wa.me/6281234567890',
      coverImageUrl: 'https://cdn.pnongki.id/places/dago-cover-new.webp',
      venuePhotos: [
        'https://cdn.pnongki.id/places/dago-cover-new.webp',
        'https://cdn.pnongki.id/places/dago-outdoor-new.webp',
      ],
    };

    const updateRes = await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send(profilePayload)
      .expect(200);

    expect(updateRes.body).toMatchObject({
      id: state.ids.placeAId,
      name: profilePayload.name,
      category: 'nongkrong',
      priceRange: profilePayload.priceRange,
      latitude: -6.88421,
      longitude: 107.61389,
      coverImageUrl: profilePayload.coverImageUrl,
      venuePhotos: profilePayload.venuePhotos,
      contactPhone: profilePayload.contactPhone,
      instagram: profilePayload.instagram,
      bookingUrl: profilePayload.bookingUrl,
    });
    expect(updateRes.body.openingHours?.days?.minggu).toBe('Tutup');

    // Verify CRUD Menu (Add & Edit + Rekomendasi + R2 menuImages)
    const menuCrudRes = await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        menus: [
          {
            id: 'menu-1',
            name: 'V60 Single Origin Malabar',
            price: 'Rp 28.000',
            category: 'kopi',
            image: 'https://cdn.pnongki.id/menus/v60-malabar.webp',
            desc: 'Manual brew floral clean finish',
            isRecommended: true,
          },
          {
            id: 'menu-2',
            name: 'Butter Croissant',
            price: 'Rp 24.000',
            category: 'pastry',
            image: 'https://cdn.pnongki.id/menus/croissant.webp',
            desc: 'Panggang hangat tiap pagi',
            isRecommended: false,
          },
        ],
        menuImages: [
          'https://cdn.pnongki.id/menus/book-page-1.webp',
          'https://cdn.pnongki.id/menus/book-page-2.webp',
        ],
      })
      .expect(200);

    expect(menuCrudRes.body.menus).toHaveLength(2);
    expect(menuCrudRes.body.menus[0]).toMatchObject({
      name: 'V60 Single Origin Malabar',
      isRecommended: true,
      tag: 'Rekomendasi',
    });
    expect(menuCrudRes.body.menus[1]).toMatchObject({
      name: 'Butter Croissant',
      isRecommended: false,
    });
    expect(menuCrudRes.body.recommendedMenu).toBe('V60 Single Origin Malabar');
    expect(menuCrudRes.body.menuImages).toHaveLength(2);

    // Delete 1 menu item & verify persisted via GET /api/places/:id
    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        menus: [menuCrudRes.body.menus[0]],
      })
      .expect(200);

    const detailRes = await request(app.getHttpServer())
      .get(placeUrl)
      .expect(200);
    expect(detailRes.body.menus).toHaveLength(1);
    expect(detailRes.body.menus[0].name).toBe('V60 Single Origin Malabar');

    // Admin can also update any place
    await request(app.getHttpServer())
      .put(placeUrl)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ openStatus: 'Buka 07:00 - 23:30' })
      .expect(200);
  });

  it('persists reservations creation, owner listing with filters, and status updates across Prisma', async () => {
    const reservationsUrl = `/api/places/${state.ids.placeAId}/reservations`;

    // Unauthenticated POST rejected (401)
    await request(app.getHttpServer())
      .post(reservationsUrl)
      .send({
        reservationDate: '2026-12-20',
        reservationTime: '14:00',
        guestsCount: 3,
      })
      .expect(401);

    // Invalid payload rejected (400)
    await request(app.getHttpServer())
      .post(reservationsUrl)
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .send({
        reservationDate: '20-12-2026',
        reservationTime: '14:00',
        guestsCount: 0,
      })
      .expect(400);

    // Authenticated mahasiswa creates two reservations on different dates
    const createRes1 = await request(app.getHttpServer())
      .post(reservationsUrl)
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .send({
        reservationDate: '2026-12-20',
        reservationTime: '14:00',
        guestsCount: 4,
        seatingArea: 'indoor',
        specialRequests: 'Dekat colokan listrik',
      })
      .expect(201);

    expect(createRes1.body).toMatchObject({
      placeId: state.ids.placeAId,
      userId: state.ids.mahasiswaId,
      guestName: 'Raka Mahasiswa',
      reservationDate: '2026-12-20',
      reservationTime: '14:00',
      guestsCount: 4,
      status: ReservationStatus.CONFIRMED,
    });
    expect(createRes1.body.bookingCode).toMatch(/^PNK-/);

    const createRes2 = await request(app.getHttpServer())
      .post(reservationsUrl)
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .send({
        reservationDate: '2026-12-22',
        reservationTime: '19:30',
        guestsCount: 2,
        needs: 'Area Outdoor santai',
      })
      .expect(201);

    // GET reservations authorization checks
    await request(app.getHttpServer()).get(reservationsUrl).expect(401);
    await request(app.getHttpServer())
      .get(reservationsUrl)
      .set('Authorization', `Bearer ${mahasiswaToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get(reservationsUrl)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .expect(403);

    // Owner A fetches all reservations (200)
    const ownerListRes = await request(app.getHttpServer())
      .get(reservationsUrl)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .expect(200);
    expect(ownerListRes.body).toHaveLength(2);

    // PATCH status authorization & validation checks
    const patchUrl1 = `${reservationsUrl}/${createRes1.body.id}`;
    const patchUrl2 = `${reservationsUrl}/${createRes2.body.id}`;

    await request(app.getHttpServer())
      .patch(patchUrl1)
      .send({ status: ReservationStatus.COMPLETED })
      .expect(401);

    await request(app.getHttpServer())
      .patch(patchUrl1)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ status: ReservationStatus.COMPLETED })
      .expect(403);

    await request(app.getHttpServer())
      .patch(patchUrl1)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ status: 'UNKNOWN_STATUS' })
      .expect(400);

    // Cross-place reservation id returns 404
    await request(app.getHttpServer())
      .patch(`/api/places/${state.ids.placeBId}/reservations/${createRes1.body.id}`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ status: ReservationStatus.COMPLETED })
      .expect(404);

    // Owner A marks res1 as COMPLETED and res2 as CANCELLED
    const completedRes = await request(app.getHttpServer())
      .patch(patchUrl1)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ status: ReservationStatus.COMPLETED })
      .expect(200);
    expect(completedRes.body.status).toBe(ReservationStatus.COMPLETED);

    const cancelledRes = await request(app.getHttpServer())
      .patch(patchUrl2)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ status: ReservationStatus.CANCELLED })
      .expect(200);
    expect(cancelledRes.body.status).toBe(ReservationStatus.CANCELLED);

    // Verify status & date filters return persisted DB statuses
    const completedFilterRes = await request(app.getHttpServer())
      .get(`${reservationsUrl}?status=COMPLETED`)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .expect(200);
    expect(completedFilterRes.body).toHaveLength(1);
    expect(completedFilterRes.body[0].id).toBe(createRes1.body.id);

    const dateFilterRes = await request(app.getHttpServer())
      .get(`${reservationsUrl}?date=2026-12-22`)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .expect(200);
    expect(dateFilterRes.body).toHaveLength(1);
    expect(dateFilterRes.body[0].id).toBe(createRes2.body.id);
    expect(dateFilterRes.body[0].status).toBe(ReservationStatus.CANCELLED);
  });

  it('documents Owner Portal endpoints with bearer security in Swagger OpenAPI spec', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(res.body.paths['/api/places/{id}']?.put?.security).toBeDefined();
    expect(
      res.body.paths['/api/places/{id}/reservations']?.get?.security,
    ).toBeDefined();
    expect(
      res.body.paths['/api/places/{id}/reservations']?.post?.security,
    ).toBeDefined();
    expect(
      res.body.paths['/api/places/{id}/reservations/{resId}']?.patch?.security,
    ).toBeDefined();
  });
});

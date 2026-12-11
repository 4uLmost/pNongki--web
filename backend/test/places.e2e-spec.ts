import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
} from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface FixturePlace {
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

const FIXTURE_PLACES: FixturePlace[] = [
  {
    id: '20000000-0000-0000-0000-000000000101',
    slug: 'koffie-dago',
    name: 'Koffie Dago Workspace',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Dago No. 112, Bandung',
    city: 'Dago, Bandung',
    latitude: -6.885,
    longitude: 107.614,
    coverImageUrl: 'https://example.com/koffie.jpg',
    rating: 4.9,
    reviewCount: 150,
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
      id: 'd1',
      placeId: '20000000-0000-0000-0000-000000000101',
      description: 'Roastery tenang untuk nugas',
      openingHours: { senin_jumat: '00:00 - 24:00', sabtu_minggu: '00:00 - 24:00' },
      facilities: ['WiFi 100 Mbps', 'Stopkontak Tiap Meja', 'Kursi Ergonomis'],
      recommendedMenu: 'Caramel Latte',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: 'https://wa.me/628111',
      contactPhone: '08111',
      instagram: '@koffie',
    },
  },
  {
    id: '20000000-0000-0000-0000-000000000102',
    slug: 'ruang-teduh',
    name: 'Ruang Teduh Dipatiukur',
    category: PlaceCategory.NONGKRONG,
    address: 'Jl. Dipatiukur No. 48, Bandung',
    city: 'Dipatiukur, Bandung',
    latitude: -6.892,
    longitude: 107.6185,
    coverImageUrl: 'https://example.com/teduh.jpg',
    rating: 4.6,
    reviewCount: 95,
    priceRange: 'Rp 18.000 - Rp 40.000',
    openStatus: 'Tutup Sementara',
    isPartner: false,
    partnershipStatus: PartnershipStatus.NONE,
    status: PlaceStatus.APPROVED,
    addedById: null,
    ownerId: null,
    createdAt: new Date('2026-11-20T10:00:00Z'),
    updatedAt: new Date('2026-11-20T10:00:00Z'),
    detail: {
      id: 'd2',
      placeId: '20000000-0000-0000-0000-000000000102',
      description: 'Backyard cafe rindang',
      openingHours: { senin_jumat: '08:00 - 22:00', sabtu_minggu: '08:00 - 23:00' },
      facilities: ['WiFi Kencang', 'Outdoor Area'],
      recommendedMenu: 'Kopi Susu',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: null,
      contactPhone: '08222',
      instagram: '@teduh',
    },
  },
  {
    id: '20000000-0000-0000-0000-000000000103',
    slug: 'kolaborasi-malang',
    name: 'Ruang Kolaborasi Malang',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Bunga Coklat No. 18, Malang',
    city: 'Lowokwaru, Malang',
    latitude: -7.942,
    longitude: 112.618,
    coverImageUrl: 'https://example.com/malang.jpg',
    rating: 4.8,
    reviewCount: 180,
    priceRange: 'Rp 22.000 - Rp 50.000',
    openStatus: 'Buka 24 Jam',
    isPartner: true,
    partnershipStatus: PartnershipStatus.APPROVED,
    status: PlaceStatus.APPROVED,
    addedById: null,
    ownerId: null,
    createdAt: new Date('2026-12-05T10:00:00Z'),
    updatedAt: new Date('2026-12-05T10:00:00Z'),
    detail: {
      id: 'd3',
      placeId: '20000000-0000-0000-0000-000000000103',
      description: 'Creative hub Malang dengan meja ergonomis',
      openingHours: { senin_jumat: '00:00 - 24:00', sabtu_minggu: '00:00 - 24:00' },
      facilities: ['WiFi Kencang', 'Kursi Ergonomis', 'Parkir Luas'],
      recommendedMenu: 'Espresso Tonic',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: null,
      contactPhone: '08333',
      instagram: '@kolabmlg',
    },
  },
  {
    id: '20000000-0000-0000-0000-000000000104',
    slug: 'nordic-low-rating',
    name: 'Nordic Corner Nugas',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Sukajadi No. 198, Bandung',
    city: 'Sukajadi, Bandung',
    latitude: -6.884,
    longitude: 107.595,
    coverImageUrl: 'https://example.com/nordic.jpg',
    rating: 4.1,
    reviewCount: 30,
    priceRange: 'Rp 20.000 - Rp 35.000',
    openStatus: 'Buka 24 Jam',
    isPartner: false,
    partnershipStatus: PartnershipStatus.NONE,
    status: PlaceStatus.APPROVED,
    addedById: null,
    ownerId: null,
    createdAt: new Date('2026-12-10T10:00:00Z'),
    updatedAt: new Date('2026-12-10T10:00:00Z'),
    detail: {
      id: 'd4',
      placeId: '20000000-0000-0000-0000-000000000104',
      description: 'Kafe nugas hemat',
      openingHours: { senin_jumat: '00:00 - 24:00', sabtu_minggu: '00:00 - 24:00' },
      facilities: ['WiFi Kencang', 'Kursi Ergonomis'],
      recommendedMenu: 'Latte',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: null,
      contactPhone: '08444',
      instagram: '@nordic',
    },
  },
  {
    id: '20000000-0000-0000-0000-000000000105',
    slug: 'rahasia-pending',
    name: 'Kafe Pending Rahasia',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Pending No. 1',
    city: 'Bandung',
    latitude: -6.89,
    longitude: 107.61,
    coverImageUrl: null,
    rating: 5.0,
    reviewCount: 999,
    priceRange: 'Gratis',
    openStatus: 'Buka 24 Jam',
    isPartner: false,
    partnershipStatus: PartnershipStatus.NONE,
    status: PlaceStatus.PENDING,
    addedById: null,
    ownerId: null,
    createdAt: new Date('2026-12-11T10:00:00Z'),
    updatedAt: new Date('2026-12-11T10:00:00Z'),
    detail: {
      id: 'd5',
      placeId: '20000000-0000-0000-0000-000000000105',
      description: 'Belum disetujui',
      openingHours: {},
      facilities: ['WiFi Kencang', 'Kursi Ergonomis'],
      recommendedMenu: 'Teh',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: null,
      contactPhone: null,
      instagram: null,
    },
  },
  {
    id: '20000000-0000-0000-0000-000000000106',
    slug: 'kafe-ditolak',
    name: 'Kafe Rejected Sembunyi',
    category: PlaceCategory.NONGKRONG,
    address: 'Jl. Ditolak No. 2',
    city: 'Bandung',
    latitude: -6.89,
    longitude: 107.61,
    coverImageUrl: null,
    rating: 5.0,
    reviewCount: 500,
    priceRange: 'Rp 10.000',
    openStatus: 'Buka 24 Jam',
    isPartner: false,
    partnershipStatus: PartnershipStatus.NONE,
    status: PlaceStatus.REJECTED,
    addedById: null,
    ownerId: null,
    createdAt: new Date('2026-12-11T10:00:00Z'),
    updatedAt: new Date('2026-12-11T10:00:00Z'),
    detail: {
      id: 'd6',
      placeId: '20000000-0000-0000-0000-000000000106',
      description: 'Ditolak admin',
      openingHours: {},
      facilities: ['WiFi Kencang'],
      recommendedMenu: 'Kopi',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: null,
      contactPhone: null,
      instagram: null,
    },
  },
];

function createPlacesPrismaMock() {
  const findMany = vi.fn().mockImplementation(async ({ where } = {}) => {
    return FIXTURE_PLACES.filter((place) => {
      if (where?.status && place.status !== where.status) return false;
      if (where?.category && place.category !== where.category) return false;
      if (where?.isPartner !== undefined && place.isPartner !== where.isPartner) {
        return false;
      }
      if (
        where?.partnershipStatus &&
        place.partnershipStatus !== where.partnershipStatus
      ) {
        return false;
      }
      if (
        where?.rating?.gte !== undefined &&
        place.rating < Number(where.rating.gte)
      ) {
        return false;
      }
      if (
        where?.city?.contains &&
        !place.city
          .toLowerCase()
          .includes(String(where.city.contains).toLowerCase())
      ) {
        return false;
      }
      return true;
    }).map((place) => ({ ...place, detail: { ...place.detail } }));
  });

  return {
    findMany,
    prisma: {
      $connect: vi.fn(),
      $disconnect: vi.fn(),
      place: {
        findMany,
      },
    },
  };
}

describe('Places Catalog HTTP Boundary (e2e)', () => {
  let app: INestApplication<App>;
  let prismaMock: ReturnType<typeof createPlacesPrismaMock>;

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.JWT_ACCESS_SECRET = 'e2e-places-access-secret-minimum-32-chars';
    process.env.JWT_REFRESH_SECRET = 'e2e-places-refresh-secret-minimum-32-chars';

    prismaMock = createPlacesPrismaMock();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock.prisma)
      .compile();

    app = moduleFixture.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('hides PENDING and REJECTED places from public GET /api/places even on exact query', async () => {
    const allRes = await request(app.getHttpServer())
      .get('/api/places?limit=20')
      .expect(200);

    expect(allRes.body.meta.total).toBe(4);
    const ids = allRes.body.data.map((p: { id: string }) => p.id);
    expect(ids).not.toContain('20000000-0000-0000-0000-000000000105');
    expect(ids).not.toContain('20000000-0000-0000-0000-000000000106');

    const secretRes = await request(app.getHttpServer())
      .get('/api/places?query=Rahasia')
      .expect(200);
    expect(secretRes.body.data).toHaveLength(0);
    expect(secretRes.body.meta.total).toBe(0);
  });

  it('supports pagination with disjoint slices and accurate metadata', async () => {
    const page1 = await request(app.getHttpServer())
      .get('/api/places?page=1&limit=2')
      .expect(200);
    const page2 = await request(app.getHttpServer())
      .get('/api/places?page=2&limit=2')
      .expect(200);

    expect(page1.body.data).toHaveLength(2);
    expect(page2.body.data).toHaveLength(2);
    expect(page1.body.meta).toMatchObject({
      page: 1,
      limit: 2,
      total: 4,
      totalPages: 2,
      hasNextPage: true,
      hasPrevPage: false,
      origin: {
        isDefault: true,
      },
    });
    expect(page2.body.meta).toMatchObject({
      page: 2,
      limit: 2,
      total: 4,
      totalPages: 2,
      hasNextPage: false,
      hasPrevPage: true,
    });

    const page1Ids = page1.body.data.map((p: { id: string }) => p.id);
    const page2Ids = page2.body.data.map((p: { id: string }) => p.id);
    expect(page1Ids.some((id: string) => page2Ids.includes(id))).toBe(false);
  });

  it('filters by category, facilities, minRating, openNow, open24Hours, and keyword query', async () => {
    const comboRes = await request(app.getHttpServer())
      .get(
        '/api/places?category=NUGAS&facilities=WiFi%20Kencang,Kursi%20Ergonomis&minRating=4.7',
      )
      .expect(200);

    expect(comboRes.body.data.map((p: { slug: string }) => p.slug)).toEqual([
      'koffie-dago',
      'kolaborasi-malang',
    ]);

    const closedRes = await request(app.getHttpServer())
      .get('/api/places?openNow=false')
      .expect(200);
    expect(closedRes.body.data.map((p: { slug: string }) => p.slug)).toEqual([
      'ruang-teduh',
    ]);

    const open24Res = await request(app.getHttpServer())
      .get('/api/places?open24Hours=true&query=Malang')
      .expect(200);
    expect(open24Res.body.data.map((p: { slug: string }) => p.slug)).toEqual([
      'kolaborasi-malang',
    ]);
  });

  it('sorts nearest first via Haversine from explicit user lat/lng and filters radiusKm', async () => {
    const malangRes = await request(app.getHttpServer())
      .get('/api/places?lat=-7.942&lng=112.618&sort=distance')
      .expect(200);

    expect(malangRes.body.meta.origin).toMatchObject({
      latitude: -7.942,
      longitude: 112.618,
      isDefault: false,
    });
    expect(malangRes.body.data[0].slug).toBe('kolaborasi-malang');
    expect(malangRes.body.data[0].distanceKm).toBe(0);

    const distances = malangRes.body.data.map(
      (p: { distanceKm: number }) => p.distanceKm,
    );
    const sortedCopy = [...distances].sort((a, b) => a - b);
    expect(distances).toEqual(sortedCopy);

    const radiusRes = await request(app.getHttpServer())
      .get('/api/places?lat=-7.942&lng=112.618&radiusKm=5')
      .expect(200);
    expect(radiusRes.body.data.map((p: { slug: string }) => p.slug)).toEqual([
      'kolaborasi-malang',
    ]);
  });

  it('rejects invalid query parameters with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .get('/api/places?category=tidak_valid')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/places?minRating=6')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/places?openNow=bukan_boolean')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/places?lat=-6.89')
      .expect(400);
  });

  it('caches identical catalog queries and documents GET /api/places in Swagger', async () => {
    const uniqueQuery = '/api/places?category=NUGAS&page=1&limit=3&sort=rating';
    const beforeCalls = prismaMock.findMany.mock.calls.length;

    const firstRes = await request(app.getHttpServer())
      .get(uniqueQuery)
      .expect(200);
    const afterFirstCalls = prismaMock.findMany.mock.calls.length;
    expect(afterFirstCalls).toBe(beforeCalls + 1);

    const secondRes = await request(app.getHttpServer())
      .get(uniqueQuery)
      .expect(200);
    const afterSecondCalls = prismaMock.findMany.mock.calls.length;
    expect(afterSecondCalls).toBe(afterFirstCalls);
    expect(secondRes.body).toEqual(firstRes.body);

    const docsRes = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);
    const placesGetDoc = docsRes.body.paths?.['/api/places']?.get;
    expect(placesGetDoc).toBeDefined();
    expect(placesGetDoc.tags).toContain('Places');
    const paramNames = (placesGetDoc.parameters || []).map(
      (p: { name: string }) => p.name,
    );
    expect(paramNames).toEqual(
      expect.arrayContaining([
        'page',
        'limit',
        'query',
        'category',
        'facilities',
        'minRating',
        'openNow',
        'lat',
        'lng',
        'radiusKm',
        'sort',
      ]),
    );
  });
});

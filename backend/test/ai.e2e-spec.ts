import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PartnershipStatus, PlaceCategory, PlaceStatus } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  GEMINI_CLIENT_ADAPTER,
  type GeminiClientPort,
} from '../src/ai/gemini.adapter.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const AI_FIXTURES = [
  {
    id: 'place-approved-1',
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
    priceRange: 'Rp 20.000 - Rp 40.000',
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
      placeId: 'place-approved-1',
      description: 'Kafe tenang untuk nugas',
      openingHours: { senin_jumat: '00:00 - 24:00', sabtu_minggu: '00:00 - 24:00' },
      facilities: ['WiFi Kencang', 'Stopkontak Tiap Meja', 'Kursi Ergonomis'],
      recommendedMenu: 'Caramel Latte',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: 'https://wa.me/628111',
      contactPhone: null,
      instagram: null,
    },
  },
  {
    id: 'place-approved-2',
    slug: 'taman-sari',
    name: 'Taman Kota & Perpustakaan',
    category: PlaceCategory.FASILITAS_PUBLIK,
    address: 'Jl. Wastukencana No. 5, Bandung',
    city: 'Bandung Tengah',
    latitude: -6.91,
    longitude: 107.608,
    coverImageUrl: 'https://example.com/taman.jpg',
    rating: 4.6,
    reviewCount: 70,
    priceRange: 'Gratis',
    openStatus: 'Buka s/d 21:00',
    isPartner: false,
    partnershipStatus: PartnershipStatus.NONE,
    status: PlaceStatus.APPROVED,
    addedById: null,
    ownerId: null,
    createdAt: new Date('2026-12-05T10:00:00Z'),
    updatedAt: new Date('2026-12-05T10:00:00Z'),
    detail: {
      id: 'd2',
      placeId: 'place-approved-2',
      description: 'Ruang publik nyaman',
      openingHours: { senin_jumat: '07:00 - 21:00', sabtu_minggu: '07:00 - 21:00' },
      facilities: ['Outdoor Area', 'WiFi Publik'],
      recommendedMenu: '',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: null,
      contactPhone: null,
      instagram: null,
    },
  },
  {
    id: 'place-pending-secret',
    slug: 'rahasia-pending',
    name: 'Kafe Belum Disetujui',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Rahasia No. 1',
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
    createdAt: new Date('2026-12-10T10:00:00Z'),
    updatedAt: new Date('2026-12-10T10:00:00Z'),
    detail: {
      id: 'd3',
      placeId: 'place-pending-secret',
      description: 'Tidak boleh muncul',
      openingHours: {},
      facilities: ['WiFi Kencang'],
      recommendedMenu: null,
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: null,
      contactPhone: null,
      instagram: null,
    },
  },
];

describe('AI Smart Recommend HTTP Boundary (e2e)', () => {
  let app: INestApplication<App>;
  let geminiStub: {
    isConfigured: ReturnType<typeof vi.fn>;
    getModelName: ReturnType<typeof vi.fn>;
    generateStructuredJson: ReturnType<typeof vi.fn>;
  };

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';

    geminiStub = {
      isConfigured: vi.fn().mockReturnValue(true),
      getModelName: vi.fn().mockReturnValue('gemini-2.5-flash'),
      generateStructuredJson: vi.fn(),
    };

    const prismaMock = {
      $connect: vi.fn(),
      $disconnect: vi.fn(),
      place: {
        findMany: vi.fn().mockImplementation(async ({ where } = {}) => {
          return AI_FIXTURES.filter((item) => {
            if (where?.status && item.status !== where.status) return false;
            return true;
          }).map((item) => ({ ...item, detail: { ...item.detail } }));
        }),
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .overrideProvider(GEMINI_CLIENT_ADAPTER)
      .useValue(geminiStub satisfies GeminiClientPort)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    geminiStub.isConfigured.mockReturnValue(true);
    geminiStub.generateStructuredJson.mockReset();
  });

  it('rejects invalid DTO prompts (<5 chars, >300 chars, partial lat/lng) with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/ai/recommend')
      .send({ prompt: 'kopi' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/ai/recommend')
      .send({ prompt: 'a'.repeat(305) })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/ai/recommend')
      .send({ prompt: 'kafe nugas tenang di bandung', latitude: -6.89 })
      .expect(400);
  });

  it('returns database-grounded Gemini recommendations, drops hallucinated IDs, and caches repeated prompts', async () => {
    geminiStub.generateStructuredJson.mockResolvedValueOnce({
      summary: 'Koffie Dago sangat cocok untuk nugas lama.',
      recommendations: [
        {
          placeId: 'id-halusinasi-tidak-ada-di-db',
          matchScore: 99,
          reason: 'Halusinasi AI',
          matchedHighlights: ['Fake'],
        },
        {
          placeId: 'place-pending-secret',
          matchScore: 95,
          reason: 'Status pending harus ditolak',
          matchedHighlights: ['Pending'],
        },
        {
          placeId: 'place-approved-1',
          matchScore: 96,
          reason: 'Memiliki WiFi kencang, colokan tiap meja, dan buka 24 jam.',
          matchedHighlights: ['WiFi Kencang', 'Buka 24 Jam', 'Stopkontak'],
        },
      ],
    });

    const first = await request(app.getHttpServer())
      .post('/api/ai/recommend')
      .send({
        prompt: 'Kafe tenang buka 24 jam untuk nugas dekat ITB',
        latitude: -6.8915,
        longitude: 107.6107,
      })
      .expect(200);

    expect(first.body.meta.source).toBe('gemini');
    expect(first.body.meta.cached).toBe(false);
    expect(first.body.recommendations).toHaveLength(1);
    expect(first.body.recommendations[0].placeId).toBe('place-approved-1');
    expect(first.body.recommendations[0].matchScore).toBe(96);
    expect(first.body.recommendations[0].place.name).toBe('Koffie Dago Workspace');
    expect(typeof first.body.recommendations[0].place.distanceKm).toBe('number');

    const second = await request(app.getHttpServer())
      .post('/api/ai/recommend')
      .send({
        prompt: '  kafe tenang buka 24 jam untuk nugas dekat itb ',
        latitude: -6.8915,
        longitude: 107.6107,
      })
      .expect(200);

    expect(second.body.meta.cached).toBe(true);
    expect(geminiStub.generateStructuredJson).toHaveBeenCalledTimes(1);
  });

  it('falls back gracefully to keyword matching when Gemini fails or hits quota', async () => {
    geminiStub.generateStructuredJson.mockRejectedValueOnce(
      new Error('429 RESOURCE_EXHAUSTED'),
    );

    const res = await request(app.getHttpServer())
      .post('/api/ai/recommend')
      .send({
        prompt: 'Rekomendasi taman publik gratis area bandung',
        latitude: -6.8915,
        longitude: 107.6107,
      })
      .expect(200);

    expect(res.body.meta.source).toBe('fallback');
    expect(res.body.meta.fallbackReason).toContain('asisten AI sedang sibuk');
    expect(res.body.meta.fallbackReason).not.toContain('RESOURCE_EXHAUSTED');
    expect(res.body.recommendations.length).toBeGreaterThan(0);
    expect(res.body.recommendations[0].placeId).toBe('place-approved-2');
  });

  it('enforces 429 rate limit after exceeding 10 AI recommendation requests per minute', async () => {
    geminiStub.generateStructuredJson.mockResolvedValue({
      summary: 'Hasil cepat',
      recommendations: [
        {
          placeId: 'place-approved-1',
          matchScore: 90,
          reason: 'Cocok untuk kerja.',
          matchedHighlights: ['WiFi'],
        },
      ],
    });

    const statuses: number[] = [];
    for (let i = 0; i < 12; i += 1) {
      const response = await request(app.getHttpServer())
        .post('/api/ai/recommend')
        .send({ prompt: `Cari spot nongkrong cepat batch ${i}` });
      statuses.push(response.status);
    }

    expect(statuses).toContain(429);
  });
});

import type { PublicPlaceItem } from '../places/places.service.js';
import {
  buildFallbackAdminAudit,
  buildFallbackRecommendations,
  buildFallbackReviewInsight,
  buildFallbackWritingDraft,
  findPotentialDuplicatePlaces,
  normalizeAdminAuditPayload,
  normalizePromptCacheKey,
  normalizeReviewInsightPayload,
  normalizeWritingAssistPayload,
  parseCachedReviewInsight,
  validateAndHydrateAiRecommendations,
} from './ai.utils.js';

function makeCandidate(overrides: Partial<PublicPlaceItem> = {}): PublicPlaceItem {
  return {
    id: 'place-1',
    slug: 'koffie-dago',
    name: 'Koffie Dago',
    category: 'nugas',
    address: 'Jl. Dago No. 10',
    city: 'Bandung',
    latitude: -6.89,
    longitude: 107.61,
    coverImageUrl: 'https://example.com/a.jpg',
    cover_image_url: 'https://example.com/a.jpg',
    imageUrl: 'https://example.com/a.jpg',
    rating: 4.8,
    reviewCount: 120,
    review_count: 120,
    priceRange: 'Rp 20.000 - Rp 35.000',
    price_range: 'Rp 20.000 - Rp 35.000',
    openStatus: 'Buka 24 Jam',
    open_status: 'Buka 24 Jam',
    isOpenNow: true,
    is24Hours: true,
    distanceKm: 1.2,
    facilities: ['WiFi Kencang', 'Stopkontak Tiap Meja', 'Kursi Ergonomis'],
    recommendedMenu: 'Latte',
    recommended_menu: 'Latte',
    bookingUrl: null,
    booking_url: null,
    isPartner: true,
    is_partner: true,
    partnershipStatus: 'approved',
    partnership_status: 'approved',
    status: 'approved',
    description: 'Kafe tenang untuk fokus nugas',
    openingHours: null,
    opening_hours: null,
    menus: [],
    menuImages: [],
    menu_images: [],
    venuePhotos: [],
    venue_photos: [],
    contactPhone: null,
    contact_phone: null,
    instagram: null,
    addedById: null,
    added_by: null,
    ownerId: null,
    owner_id: null,
    createdAt: '2026-12-01T00:00:00Z',
    created_at: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}

describe('ai.utils', () => {
  it('normalizes cache keys consistently across casing and whitespace', () => {
    const k1 = normalizePromptCacheKey('  Kafe   Nugas Dago ', 'Bandung', -6.8915, 107.6107);
    const k2 = normalizePromptCacheKey('kafe nugas dago', ' bandung ', -6.892, 107.612);
    expect(k1).toBe(k2);
  });

  it('drops hallucinated placeIds and duplicates while clamping matchScore', () => {
    const valid = makeCandidate({ id: 'real-1', name: 'Real Cafe' });
    const map = new Map([[valid.id, valid]]);

    const result = validateAndHydrateAiRecommendations([
      { placeId: 'hallucinated-999', matchScore: 99, reason: 'Fake place' },
      { placeId: 'real-1', matchScore: 145, reason: 'Cocok banget', matchedHighlights: ['WiFi', 'Colokan', 'Tenang', 'Extra'] },
      { placeId: 'real-1', matchScore: 70, reason: 'Duplicate should drop' },
    ], map);

    expect(result).toHaveLength(1);
    expect(result[0].placeId).toBe('real-1');
    expect(result[0].matchScore).toBe(100);
    expect(result[0].matchedHighlights).toEqual(['WiFi', 'Colokan', 'Tenang']);
    expect(result[0].place.name).toBe('Real Cafe');
  });

  it('builds keyword fallback recommendations ordered by relevance and constraints', () => {
    const studySpot = makeCandidate({
      id: 'study-1',
      name: 'Nugas Corner 24 Jam',
      category: 'nugas',
      is24Hours: true,
      facilities: ['WiFi 100 Mbps', 'Stopkontak Tiap Meja', 'Kursi Ergonomis'],
    });
    const sportSpot = makeCandidate({
      id: 'sport-1',
      name: 'GOR Badminton',
      category: 'olahraga',
      is24Hours: false,
      facilities: ['Parkir Luas'],
      rating: 4.5,
      distanceKm: 5,
    });

    const fallback = buildFallbackRecommendations(
      'Kafe nugas buka 24 jam ada wifi dan colokan',
      [sportSpot, studySpot],
    );

    expect(fallback.recommendations).toHaveLength(2);
    expect(fallback.recommendations[0].placeId).toBe('study-1');
    expect(fallback.recommendations[0].matchScore).toBeGreaterThanOrEqual(80);
  });

  it('normalizes AI review insight payload and validates cached DB objects', () => {
    const normalized = normalizeReviewInsightPayload({
      overallSentiment: 'positive',
      summary: '  Suasana tenang dengan WiFi cepat.  ',
      strengths: ['WiFi cepat', 'wifi cepat', ' Colokan banyak ', ''],
      weaknesses: ['Parkir sempit'],
      actionItems: ['Tambah rak helm', 'Perjelas papan parkir'],
    });

    expect(normalized).toEqual({
      overallSentiment: 'POSITIF',
      summary: 'Suasana tenang dengan WiFi cepat.',
      strengths: ['WiFi cepat', 'Colokan banyak'],
      weaknesses: ['Parkir sempit'],
      actionItems: ['Tambah rak helm', 'Perjelas papan parkir'],
    });

    const cached = parseCachedReviewInsight({
      ...normalized,
      analyzedReviewCount: 12,
      totalReviewsAtGeneration: 12,
      latestReviewCreatedAt: '2026-12-16T08:00:00.000Z',
      source: 'gemini',
      model: 'gemini-3.5-flash-lite',
    });

    expect(cached?.analyzedReviewCount).toBe(12);
    expect(cached?.source).toBe('gemini');
    expect(parseCachedReviewInsight({ summary: 'Missing counts' })).toBeNull();
  });

  it('builds deterministic fallback review insight when Gemini is unavailable', () => {
    const fallback = buildFallbackReviewInsight('Koffie Dago', [
      {
        score: 5,
        reviewText: 'Tempatnya tenang dan colokan aman.',
        facilityScore: 5,
        atmosphereScore: 4,
        valueScore: 4,
        serviceScore: 5,
        createdAt: '2026-12-16T10:00:00.000Z',
      },
      {
        score: 4,
        reviewText: 'Kopi enak tapi toilet perlu dicek berkala.',
        facilityScore: 4,
        atmosphereScore: 4,
        valueScore: 4,
        serviceScore: 3,
        createdAt: '2026-12-15T10:00:00.000Z',
      },
    ]);

    expect(fallback.overallSentiment).toBe('POSITIF');
    expect(fallback.summary).toContain('Koffie Dago');
    expect(fallback.strengths.length).toBeGreaterThan(0);
    expect(fallback.actionItems.length).toBeGreaterThan(0);
  });

  it('normalizes AI writing assistant payloads, strips wrappers, and enforces mode limits', () => {
    const longDraft = `Berikut drafnya: "${'Kafe nyaman dengan WiFi kencang dan banyak colokan di area Dago. '.repeat(12)}"`;
    const placeRes = normalizeWritingAssistPayload(
      { reply: '  Sudah dirapikan.  ', draft: longDraft },
      'place-description',
    );
    expect(placeRes).not.toBeNull();
    expect(placeRes?.draft.length).toBeLessThanOrEqual(350);
    expect(placeRes?.draft.startsWith('Berikut drafnya:')).toBe(false);
    expect(placeRes?.reply).toBe('Sudah dirapikan.');

    expect(normalizeWritingAssistPayload({ draft: 'pendek' }, 'review')).toBeNull();
  });

  it('builds deterministic fallback drafts for place description, review, and thread modes', () => {
    const placeFallback = buildFallbackWritingDraft(
      'place-description',
      'banyak colokan dan suasana tenang buat nugas',
      {
        placeName: 'Koffie Dago',
        categories: ['Nugas'],
        city: 'Bandung',
        district: 'Dago',
        priceRange: 'Rp 20.000 - Rp 35.000',
      },
    );
    expect(placeFallback.draft).toContain('Koffie Dago');
    expect(placeFallback.draft.length).toBeLessThanOrEqual(350);

    const reviewFallback = buildFallbackWritingDraft(
      'review',
      'kopi susunya enak dan wifi stabil banget',
      { placeName: 'Koffie Dago', overallScore: 5, visitWith: 'Sendiri' },
    );
    expect(reviewFallback.draft).toContain('5/5');
    expect(reviewFallback.draft.length).toBeLessThanOrEqual(1000);

    const threadFallback = buildFallbackWritingDraft(
      'thread',
      'lagi cari spot nugas buka malam dekat Dipatiukur',
    );
    expect(threadFallback.draft.length).toBeGreaterThan(20);
    expect(threadFallback.draft.length).toBeLessThanOrEqual(2000);
  });

  it('detects potential duplicate places by normalized name and proximity', () => {
    const duplicates = findPotentialDuplicatePlaces(
      {
        id: 'new-1',
        name: 'Koffie Dago!',
        city: 'Bandung',
        latitude: -6.8902,
        longitude: 107.6101,
      },
      [
        {
          id: 'existing-1',
          name: 'Koffie Dago',
          city: 'Bandung',
          address: 'Jl. Dago No. 10',
          latitude: -6.8901,
          longitude: 107.6101,
          status: 'APPROVED',
        },
        {
          id: 'other-city',
          name: 'Kopi Senja',
          city: 'Jakarta',
          address: 'Jl. Senopati',
          latitude: -6.23,
          longitude: 106.81,
          status: 'APPROVED',
        },
      ],
    );

    expect(duplicates).toHaveLength(1);
    expect(duplicates[0].placeId).toBe('existing-1');
    expect(duplicates[0].distanceKm).not.toBeNull();
  });

  it('normalizes admin audit payloads and builds deterministic fallback verdicts', () => {
    const normalized = normalizeAdminAuditPayload(
      {
        recommendation: 'review_manual',
        qualityScore: 140,
        summary: 'Data cukup lengkap — namun perlu cek ulang koordinat.',
        flags: [{ code: 'coords drift', severity: 'high', message: 'Pin sedikit meleset' }],
        strengths: ['Foto jelas', 'foto jelas'],
        suggestedNote: 'Mohon cek ulang titik lokasi peta.',
      },
      [],
    );

    expect(normalized).not.toBeNull();
    expect(normalized?.recommendation).toBe('REVIEW_MANUAL');
    expect(normalized?.qualityScore).toBe(100);
    expect(normalized?.summary.includes('—')).toBe(false);
    expect(normalized?.flags[0]).toEqual({
      code: 'COORDS_DRIFT',
      severity: 'HIGH',
      message: 'Pin sedikit meleset',
    });
    expect(normalized?.strengths).toEqual(['Foto jelas']);

    const spamFallback = buildFallbackAdminAudit(
      {
        id: 'spam-1',
        name: 'testing2',
        categories: [],
        address: 'Jl. A',
        city: 'Bandung',
        latitude: 0,
        longitude: 0,
        priceRange: '',
        openStatus: '',
        description: 'dummy test',
        openingHours: null,
        facilities: [],
        recommendedMenu: '',
        menusCount: 0,
        menuImagesCount: 0,
        hasCoverImage: false,
        venuePhotosCount: 0,
        contactPhone: null,
        instagram: null,
        bookingUrl: null,
        status: 'pending',
        partnershipStatus: 'none',
        latestClaim: null,
      },
      'place',
      [],
    );
    expect(spamFallback.recommendation).toBe('REJECT');
    expect(spamFallback.qualityScore).toBeLessThan(50);

    const completeFallback = buildFallbackAdminAudit(
      {
        id: 'ok-1',
        name: 'Ruang Seduh Dago',
        categories: ['nugas', 'nongkrong'],
        address: 'Jl. Ir. H. Juanda No. 123, Bandung',
        city: 'Bandung',
        latitude: -6.8905,
        longitude: 107.6108,
        priceRange: 'Rp 20.000 - Rp 35.000',
        openStatus: 'Buka 08:00 - 22:00',
        description: 'Kafe tenang dengan WiFi cepat, stopkontak di tiap meja, dan area outdoor sejuk.',
        openingHours: { senin_jumat: '08:00 - 22:00' },
        facilities: ['WiFi Kencang', 'Stopkontak'],
        recommendedMenu: 'Es Kopi Susu',
        menusCount: 3,
        menuImagesCount: 1,
        hasCoverImage: true,
        venuePhotosCount: 2,
        contactPhone: '081234567890',
        instagram: '@ruangseduh',
        bookingUrl: null,
        status: 'pending',
        partnershipStatus: 'none',
        latestClaim: null,
      },
      'place',
      [],
    );
    expect(completeFallback.recommendation).toBe('APPROVE');
    expect(completeFallback.qualityScore).toBe(100);
    expect(completeFallback.suggestedNote.length).toBeLessThanOrEqual(500);
  });
});

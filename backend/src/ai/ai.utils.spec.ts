import type { PublicPlaceItem } from '../places/places.service.js';
import {
  buildFallbackRecommendations,
  normalizePromptCacheKey,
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
});

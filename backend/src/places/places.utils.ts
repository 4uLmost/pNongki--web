import { ForbiddenException } from '@nestjs/common';
import { PlaceCategory, Prisma, UserRole } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';

export const DEFAULT_ORIGIN_LAT = -6.8915;
export const DEFAULT_ORIGIN_LNG = 107.6107;
export const CATALOG_CACHE_TTL_MS = 30_000;

export const ALLOWED_CATEGORY_FILTERS = [
  'all',
  'nongkrong',
  'nugas',
  'olahraga',
  'fasilitas_publik',
  'fasilitas-publik',
  'fasilitas-umum',
  'baru-ditambahkan',
  'baru',
  'trending',
  'partnership',
] as const;

export const ALLOWED_SORT_OPTIONS = [
  'distance',
  'rating',
  'newest',
  'popular',
  'default',
] as const;

export type AllowedSortOption = (typeof ALLOWED_SORT_OPTIONS)[number];

const FACILITY_SYNONYMS: Record<string, string[]> = {
  'wifi kencang': ['wifi', 'wi-fi', 'internet', 'koneksi'],
  'stopkontak / colokan': [
    'stopkontak',
    'colokan',
    'listrik',
    'stop kontak',
    'power',
  ],
  'kursi ergonomis': ['kursi', 'ergonomis', 'sofa', 'tempat duduk', 'duduk'],
  'outdoor area': ['outdoor', 'terbuka', 'rooftop', 'smoking', 'halaman'],
  'parkir luas': ['parkir', 'parking', 'motor', 'mobil', 'kendaraan'],
};

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return 0;
  }

  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((earthRadiusKm * c).toFixed(2));
}

export function normalizeCategoryFilter(raw?: string): string {
  if (!raw) return 'all';
  return raw.trim().toLowerCase().replace(/\s+/g, '_');
}

export function mapCategoryToPrismaEnum(
  normalized: string,
): PlaceCategory | null {
  switch (normalized) {
    case 'nongkrong':
      return PlaceCategory.NONGKRONG;
    case 'nugas':
      return PlaceCategory.NUGAS;
    case 'olahraga':
      return PlaceCategory.OLAHRAGA;
    case 'fasilitas_publik':
    case 'fasilitas-publik':
    case 'fasilitas-umum':
      return PlaceCategory.FASILITAS_PUBLIK;
    default:
      return null;
  }
}

export function resolvePlaceCategories(
  rawCategories: readonly (PlaceCategory | string)[] | null | undefined,
  fallbackCategory: PlaceCategory | string | null | undefined,
): PlaceCategory[] {
  const result: PlaceCategory[] = [];
  const pushUnique = (raw: PlaceCategory | string | null | undefined) => {
    if (!raw) return;
    const mapped = mapCategoryToPrismaEnum(normalizeCategoryFilter(String(raw)));
    if (mapped && !result.includes(mapped)) {
      result.push(mapped);
    }
  };

  if (Array.isArray(rawCategories)) {
    for (const item of rawCategories) {
      pushUnique(item);
    }
  }
  if (result.length === 0) {
    pushUnique(fallbackCategory);
  }
  return result.length > 0 ? result : [PlaceCategory.NONGKRONG];
}

export function isPlace24Hours(openStatus?: string | null): boolean {
  const text = (openStatus || '').toLowerCase();
  return (
    text.includes('24 jam') ||
    text.includes('24jam') ||
    text.includes('24 hours') ||
    text.includes('00:00 - 24:00') ||
    text.includes('00:00 - 00:00')
  );
}

function parseMinutes(hoursRaw: string, minutesRaw: string): number | null {
  const h = Number(hoursRaw);
  const m = Number(minutesRaw);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 24 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

function parseRangeMinutes(text: string): { open: number; close: number } | null {
  const rangeMatch = text.match(
    /(\d{1,2})[:.](\d{2})\s*(?:-|–|s\/d)\s*(\d{1,2})[:.](\d{2})/i,
  );
  if (rangeMatch) {
    const open = parseMinutes(rangeMatch[1], rangeMatch[2]);
    let close = parseMinutes(rangeMatch[3], rangeMatch[4]);
    if (open !== null && close !== null) {
      if (close === 0 && open > 0) {
        close = 24 * 60;
      }
      return { open, close };
    }
  }

  const untilMatch = text.match(/s\/d\s*(\d{1,2})[:.](\d{2})/i);
  if (untilMatch) {
    let close = parseMinutes(untilMatch[1], untilMatch[2]);
    if (close !== null) {
      const open = 8 * 60;
      if (close === 0) {
        close = 24 * 60;
      }
      return { open, close };
    }
  }

  return null;
}

function isWithinRange(currentMinutes: number, open: number, close: number): boolean {
  if (close >= open) {
    return currentMinutes >= open && currentMinutes <= close;
  }
  return currentMinutes >= open || currentMinutes <= close;
}

const DAY_KEYS_WIB = [
  'minggu',
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
] as const;

export function isPlaceOpenNow(
  openStatus?: string | null,
  openingHours?: unknown,
  now: Date = new Date(),
): boolean {
  if (isPlace24Hours(openStatus)) {
    return true;
  }

  const normalizedStatus = (openStatus || '').toLowerCase();
  if (
    (normalizedStatus.includes('tutup') || normalizedStatus.includes('closed')) &&
    !normalizedStatus.includes('buka')
  ) {
    return false;
  }

  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const currentMinutes = wib.getUTCHours() * 60 + wib.getUTCMinutes();
  const statusRange = parseRangeMinutes(normalizedStatus);
  if (statusRange) {
    return isWithinRange(currentMinutes, statusRange.open, statusRange.close);
  }

  if (openingHours && typeof openingHours === 'object' && !Array.isArray(openingHours)) {
    const hoursMap = openingHours as Record<string, unknown>;
    if (hoursMap.is24Hours === true) {
      return true;
    }

    const day = wib.getUTCDay();
    if (hoursMap.days && typeof hoursMap.days === 'object' && !Array.isArray(hoursMap.days)) {
      const daysMap = hoursMap.days as Record<string, unknown>;
      const dayKey = DAY_KEYS_WIB[day];
      const daySchedule = daysMap[dayKey];
      if (typeof daySchedule === 'string') {
        const cleanSchedule = daySchedule.trim().toLowerCase();
        if (cleanSchedule === 'tutup' || cleanSchedule === 'closed') {
          return false;
        }
        if (isPlace24Hours(daySchedule)) return true;
        const dayRange = parseRangeMinutes(daySchedule);
        if (dayRange) {
          return isWithinRange(currentMinutes, dayRange.open, dayRange.close);
        }
      }
    }

    const isWeekend = day === 0 || day === 6;
    const candidate = isWeekend
      ? hoursMap.sabtu_minggu ?? hoursMap.weekend ?? hoursMap.senin_jumat ?? hoursMap.weekday
      : hoursMap.senin_jumat ?? hoursMap.weekday ?? hoursMap.sabtu_minggu ?? hoursMap.weekend;

    if (typeof candidate === 'string') {
      if (isPlace24Hours(candidate)) return true;
      const hoursRange = parseRangeMinutes(candidate);
      if (hoursRange) {
        return isWithinRange(currentMinutes, hoursRange.open, hoursRange.close);
      }
    }
  }

  return true;
}

function normalizeFacilityText(value: string): string {
  return value.toLowerCase().replace(/[-_/]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function matchesFacilities(
  placeFacilities: string[],
  requestedFacilities: string[],
): boolean {
  if (!requestedFacilities.length) return true;
  const combined = normalizeFacilityText(placeFacilities.join(' '));
  if (!combined) return false;

  return requestedFacilities.every((requested) => {
    const key = requested.trim().toLowerCase();
    const synonyms = FACILITY_SYNONYMS[key];
    if (synonyms) {
      return synonyms.some((term) => combined.includes(normalizeFacilityText(term)));
    }
    return combined.includes(normalizeFacilityText(requested));
  });
}

export function isPlaceNew(createdAt: Date, now: Date = new Date()): boolean {
  const time = createdAt instanceof Date ? createdAt.getTime() : new Date(createdAt).getTime();
  if (Number.isNaN(time)) return false;
  return now.getTime() - time <= FOURTEEN_DAYS_MS;
}

export function isPlaceTrending(rating: number, reviewCount: number): boolean {
  return (rating >= 4.7 && reviewCount >= 80) || (rating >= 4.8 && reviewCount >= 50);
}

export function matchesSearchQuery(
  place: {
    name: string;
    address: string;
    city: string;
    description?: string | null;
    recommendedMenu?: string | null;
    facilities: string[];
  },
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    place.name,
    place.address,
    place.city,
    place.description || '',
    place.recommendedMenu || '',
    ...place.facilities,
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(q);
}

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolvePlaceWhere(idOrSlug: string): Prisma.PlaceWhereUniqueInput {
  const clean = String(idOrSlug || '').trim();
  return UUID_REGEX.test(clean) ? { id: clean } : { slug: clean };
}

export function assertOwnerOrAdmin(
  place: { ownerId: string | null },
  actor: AuthenticatedUser,
  message: string,
): void {
  const isAdminActor =
    actor.role === UserRole.ADMIN || actor.role === UserRole.SUPER_ADMIN;
  const isVerifiedOwner =
    Boolean(place.ownerId) && place.ownerId === actor.sub;

  if (!isAdminActor && !isVerifiedOwner) {
    throw new ForbiddenException(message);
  }
}

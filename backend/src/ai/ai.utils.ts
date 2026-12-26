import type { PublicPlaceItem } from '../places/places.service.js';
import { calculateHaversineKm, matchesFacilities } from '../places/places.utils.js';

export const AI_CACHE_TTL_MS = 300_000;
export const AI_INSIGHT_COOLDOWN_MS = 60_000;
export const MAX_INSIGHT_REVIEWS = 30;

export type ReviewInsightSentiment = 'POSITIF' | 'CAMPURAN' | 'NEGATIF' | 'NETRAL';

export interface StructuredReviewInsightPayload {
  overallSentiment: ReviewInsightSentiment;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  actionItems: string[];
}

export interface StoredReviewInsightCache extends StructuredReviewInsightPayload {
  analyzedReviewCount: number;
  totalReviewsAtGeneration: number;
  latestReviewCreatedAt: string | null;
  source: 'gemini' | 'fallback';
  model: string;
}

export interface ReviewInsightSourceItem {
  score: number;
  reviewText: string;
  visitWith?: string | null;
  facilityScore?: number | null;
  atmosphereScore?: number | null;
  valueScore?: number | null;
  serviceScore?: number | null;
  createdAt: Date | string;
}

export interface RawAiRecommendationItem {
  placeId?: unknown;
  matchScore?: unknown;
  reason?: unknown;
  matchedHighlights?: unknown;
}

export interface GroundedAiRecommendation {
  placeId: string;
  matchScore: number;
  reason: string;
  matchedHighlights: string[];
  place: PublicPlaceItem;
}

export interface CompactPlaceForPrompt {
  placeId: string;
  name: string;
  category: string;
  city: string;
  address: string;
  priceRange: string;
  openStatus: string;
  isOpenNow: boolean;
  is24Hours: boolean;
  isPartner: boolean;
  rating: number;
  reviewCount: number;
  distanceKm: number;
  facilities: string[];
  recommendedMenu: string;
  description: string;
}

export function normalizePromptCacheKey(
  prompt: string,
  city: string | undefined,
  latitude: number,
  longitude: number,
): string {
  const cleanPrompt = prompt
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const cleanCity = (city || '').trim().toLowerCase();
  return `ai:recommend:${JSON.stringify({
    p: cleanPrompt,
    c: cleanCity,
    lat: Number(latitude.toFixed(2)),
    lng: Number(longitude.toFixed(2)),
  })}`;
}

export function toCompactPromptCandidate(place: PublicPlaceItem): CompactPlaceForPrompt {
  return {
    placeId: place.id,
    name: place.name,
    category: place.category,
    city: place.city,
    address: place.address,
    priceRange: place.priceRange,
    openStatus: place.openStatus,
    isOpenNow: place.isOpenNow,
    is24Hours: place.is24Hours,
    isPartner: place.isPartner,
    rating: place.rating,
    reviewCount: place.reviewCount,
    distanceKm: place.distanceKm,
    facilities: place.facilities.slice(0, 6),
    recommendedMenu: place.recommendedMenu,
    description: place.description.slice(0, 140),
  };
}

export function validateAndHydrateAiRecommendations(
  rawList: RawAiRecommendationItem[],
  candidateMap: Map<string, PublicPlaceItem>,
  limit = 5,
): GroundedAiRecommendation[] {
  if (!Array.isArray(rawList) || candidateMap.size === 0) {
    return [];
  }

  const seenIds = new Set<string>();
  const validated: GroundedAiRecommendation[] = [];

  for (const entry of rawList) {
    if (!entry || typeof entry.placeId !== 'string') continue;
    const placeId = entry.placeId.trim();
    if (!placeId || seenIds.has(placeId)) continue;

    const realPlace = candidateMap.get(placeId);
    if (!realPlace) continue;

    seenIds.add(placeId);

    const numericScore = Number(entry.matchScore);
    const matchScore = Number.isFinite(numericScore)
      ? Math.min(100, Math.max(0, Math.round(numericScore)))
      : 85;

    const reason =
      typeof entry.reason === 'string' && entry.reason.trim().length > 0
        ? entry.reason.trim().slice(0, 220)
        : `Cocok dengan preferensi Anda di ${realPlace.city}.`;

    const matchedHighlights = Array.isArray(entry.matchedHighlights)
      ? entry.matchedHighlights
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim().slice(0, 48))
          .slice(0, 3)
      : realPlace.facilities.slice(0, 3);

    validated.push({
      placeId: realPlace.id,
      matchScore,
      reason,
      matchedHighlights,
      place: realPlace,
    });

    if (validated.length >= limit) break;
  }

  return validated;
}

const KEYWORD_GROUPS: Array<{
  terms: string[];
  facilityQuery?: string;
  category?: string;
  highlight: string;
}> = [
  { terms: ['wifi', 'wi-fi', 'internet', 'kencang'], facilityQuery: 'wifi kencang', highlight: 'WiFi Kencang' },
  { terms: ['colokan', 'stopkontak', 'stop kontak', 'listrik', 'charger'], facilityQuery: 'stopkontak / colokan', highlight: 'Banyak Colokan' },
  { terms: ['kursi', 'ergonomis', 'sofa', 'nyaman', 'tenang', 'fokus'], facilityQuery: 'kursi ergonomis', highlight: 'Nyaman untuk Nugas' },
  { terms: ['outdoor', 'rooftop', 'taman', 'terbuka', 'sejuk', 'sore'], facilityQuery: 'outdoor area', highlight: 'Area Outdoor' },
  { terms: ['parkir', 'mobil', 'motor'], facilityQuery: 'parkir luas', highlight: 'Parkir Luas' },
  { terms: ['nugas', 'kerja', 'skripsi', 'laptop', 'belajar', 'coworking', 'meeting'], category: 'nugas', highlight: 'Spot Nugas & Kerja' },
  { terms: ['nongkrong', 'chill', 'kopi', 'kafe', 'hangout', 'santai'], category: 'nongkrong', highlight: 'Suasana Nongkrong' },
  { terms: ['olahraga', 'badminton', 'futsal', 'gym', 'padel', 'sport', 'fitness'], category: 'olahraga', highlight: 'Aktivitas Olahraga' },
  { terms: ['publik', 'gratis', 'perpustakaan', 'museum', 'taman kota'], category: 'fasilitas_publik', highlight: 'Fasilitas Publik' },
];

function extractPromptTokens(prompt: string): string[] {
  return prompt
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3);
}

export function buildFallbackRecommendations(
  prompt: string,
  candidates: PublicPlaceItem[],
  limit = 4,
): { summary: string; recommendations: GroundedAiRecommendation[] } {
  if (!candidates.length) {
    return {
      summary: 'Belum ada tempat berstatus disetujui yang tersedia untuk direkomendasikan.',
      recommendations: [],
    };
  }

  const lowerPrompt = prompt.toLowerCase();
  const tokens = extractPromptTokens(prompt);
  const wants24Hours = lowerPrompt.includes('24 jam') || lowerPrompt.includes('begadang') || lowerPrompt.includes('tengah malam');
  const wantsOpenNow = lowerPrompt.includes('buka') || lowerPrompt.includes('sekarang') || lowerPrompt.includes('malam');
  const wantsBudget = lowerPrompt.includes('hemat') || lowerPrompt.includes('murah') || lowerPrompt.includes('gratis') || lowerPrompt.includes('terjangkau');

  const scored = candidates.map((place) => {
    let score = 48;
    const highlights: string[] = [];
    const reasons: string[] = [];

    const haystack = [
      place.name,
      place.category,
      place.city,
      place.address,
      place.priceRange,
      place.description,
      place.recommendedMenu,
      ...place.facilities,
    ]
      .join(' ')
      .toLowerCase();

    for (const group of KEYWORD_GROUPS) {
      const requested = group.terms.some((term) => lowerPrompt.includes(term));
      if (!requested) continue;

      if (group.facilityQuery && matchesFacilities(place.facilities, [group.facilityQuery])) {
        score += 14;
        highlights.push(group.highlight);
      } else if (group.category && place.category === group.category) {
        score += 15;
        highlights.push(group.highlight);
      }
    }

    let tokenHits = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        tokenHits += 1;
      }
    }
    score += Math.min(20, tokenHits * 5);

    if (wants24Hours && place.is24Hours) {
      score += 18;
      highlights.push('Buka 24 Jam');
    } else if (wantsOpenNow && place.isOpenNow) {
      score += 10;
      highlights.push('Sedang Buka');
    }

    if (wantsBudget) {
      const lowerPrice = place.priceRange.toLowerCase();
      if (lowerPrice.includes('gratis') || /1[0-9]\.000|2[0-5]\.000/.test(lowerPrice)) {
        score += 12;
        highlights.push('Harga Ramah Mahasiswa');
      }
    }

    score += Math.round(place.rating * 3);
    if (place.distanceKm <= 3) {
      score += 8;
    } else if (place.distanceKm <= 8) {
      score += 4;
    }

    if (highlights.length === 0) {
      highlights.push(...place.facilities.slice(0, 2));
    }

    const uniqueHighlights = Array.from(new Set(highlights)).slice(0, 3);
    if (uniqueHighlights.length > 0) {
      reasons.push(`Memiliki ${uniqueHighlights.join(', ')}`);
    }
    reasons.push(`berjarak ${place.distanceKm.toFixed(1)} km di ${place.city}`);

    const matchScore = Math.min(96, Math.max(60, Math.round(score)));
    return {
      placeId: place.id,
      matchScore,
      reason: `${reasons.join(' dan ')}.`,
      matchedHighlights: uniqueHighlights,
      place,
    };
  });

  scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    if (b.place.rating !== a.place.rating) return b.place.rating - a.place.rating;
    return a.place.distanceKm - b.place.distanceKm;
  });

  const top = scored.slice(0, limit);
  const topNames = top.map((item) => item.place.name).join(', ');
  return {
    summary: `Menampilkan ${top.length} spot terbaik (${topNames}) berdasarkan kecocokan kata kunci, fasilitas, rating, dan jarak dari lokasi Anda.`,
    recommendations: top,
  };
}

function normalizeSentimentLabel(raw: unknown): ReviewInsightSentiment {
  const clean = String(raw || '').trim().toUpperCase();
  if (clean === 'POSITIF' || clean === 'POSITIVE') return 'POSITIF';
  if (clean === 'NEGATIF' || clean === 'NEGATIVE') return 'NEGATIF';
  if (clean === 'CAMPURAN' || clean === 'MIXED') return 'CAMPURAN';
  return 'CAMPURAN';
}

function normalizeInsightList(raw: unknown, maxItems = 5): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    const clean = entry.trim().slice(0, 200);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function normalizeReviewInsightPayload(
  raw: Record<string, unknown> | null | undefined,
): StructuredReviewInsightPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const summary =
    typeof raw.summary === 'string' ? raw.summary.trim().slice(0, 500) : '';
  if (!summary) return null;

  return {
    overallSentiment: normalizeSentimentLabel(raw.overallSentiment),
    summary,
    strengths: normalizeInsightList(raw.strengths),
    weaknesses: normalizeInsightList(raw.weaknesses),
    actionItems: normalizeInsightList(raw.actionItems),
  };
}

export function parseCachedReviewInsight(
  raw: unknown,
): StoredReviewInsightCache | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const normalized = normalizeReviewInsightPayload(record);
  if (!normalized) return null;

  const analyzedReviewCount = Number(record.analyzedReviewCount);
  const totalReviewsAtGeneration = Number(record.totalReviewsAtGeneration);
  if (
    !Number.isFinite(analyzedReviewCount) ||
    !Number.isFinite(totalReviewsAtGeneration)
  ) {
    return null;
  }

  return {
    ...normalized,
    analyzedReviewCount,
    totalReviewsAtGeneration,
    latestReviewCreatedAt:
      typeof record.latestReviewCreatedAt === 'string'
        ? record.latestReviewCreatedAt
        : null,
    source: record.source === 'gemini' ? 'gemini' : 'fallback',
    model: typeof record.model === 'string' ? record.model : 'gemini',
  };
}

export function buildFallbackReviewInsight(
  placeName: string,
  reviews: ReviewInsightSourceItem[],
): StructuredReviewInsightPayload {
  if (!reviews.length) {
    return {
      overallSentiment: 'NETRAL',
      summary: `Belum ada ulasan pengunjung untuk ${placeName}.`,
      strengths: [],
      weaknesses: [],
      actionItems: [
        'Ajak pengunjung menulis ulasan setelah berkunjung agar AI dapat memetakan masukan.',
      ],
    };
  }

  const avgScore =
    reviews.reduce((sum, item) => sum + (Number(item.score) || 0), 0) /
    reviews.length;
  const overallSentiment: ReviewInsightSentiment =
    avgScore >= 4.0 ? 'POSITIF' : avgScore >= 3.0 ? 'CAMPURAN' : 'NEGATIF';

  const aspectBuckets: Array<{ key: keyof ReviewInsightSourceItem; label: string }> = [
    { key: 'facilityScore', label: 'Fasilitas & Stopkontak' },
    { key: 'atmosphereScore', label: 'Suasana & Kenyamanan' },
    { key: 'valueScore', label: 'Kesesuaian Harga' },
    { key: 'serviceScore', label: 'Kecepatan & Keramahan Layanan' },
  ];

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  for (const bucket of aspectBuckets) {
    const vals = reviews
      .map((r) => Number(r[bucket.key]))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (vals.length === 0) continue;
    const aspectAvg = vals.reduce((a, b) => a + b, 0) / vals.length;
    if (aspectAvg >= 4.0) {
      strengths.push(`${bucket.label} dinilai baik (rata-rata ${aspectAvg.toFixed(1)}/5).`);
    } else if (aspectAvg < 3.5) {
      weaknesses.push(`${bucket.label} perlu peningkatan (rata-rata ${aspectAvg.toFixed(1)}/5).`);
    }
  }

  if (strengths.length === 0) {
    const positiveReview = reviews.find((r) => r.score >= 4 && r.reviewText.trim());
    if (positiveReview) {
      strengths.push(`Ulasan positif menyoroti: "${positiveReview.reviewText.trim().slice(0, 120)}"`);
    } else {
      strengths.push(`Rata-rata penilaian pengunjung berada di ${avgScore.toFixed(1)} dari 5.`);
    }
  }

  if (weaknesses.length === 0) {
    const criticalReview = reviews.find((r) => r.score <= 3 && r.reviewText.trim());
    if (criticalReview) {
      weaknesses.push(`Catatan perbaikan pengunjung: "${criticalReview.reviewText.trim().slice(0, 120)}"`);
    }
  }

  const actionItems = [
    'Tanggapi ulasan pengunjung terbaru secara personal untuk menjaga kepercayaan komunitas.',
    weaknesses.length > 0
      ? 'Prioritaskan perbaikan pada aspek yang mendapat skor atau catatan terendah dari pengunjung.'
      : 'Pertahankan konsistensi kualitas layanan, menu, dan kenyamanan ruangan saat jam ramai.',
  ];

  return {
    overallSentiment,
    summary: `Berdasarkan ${reviews.length} ulasan terbaru untuk ${placeName}, sentimen pengunjung cenderung ${overallSentiment.toLowerCase()} dengan rata-rata rating ${avgScore.toFixed(1)}/5.`,
    strengths: strengths.slice(0, 4),
    weaknesses: weaknesses.slice(0, 4),
    actionItems,
  };
}

export type WritingAssistMode = 'place-description' | 'review' | 'thread';

export const WRITING_ASSIST_LIMITS: Record<WritingAssistMode, number> = {
  'place-description': 350,
  review: 1000,
  thread: 2000,
};

export interface WritingAssistContext {
  placeName?: string;
  categories?: string[];
  city?: string;
  district?: string;
  priceRange?: string;
  address?: string;
  overallScore?: number;
  visitWith?: string;
  aspectScores?: {
    facilityScore?: number;
    atmosphereScore?: number;
    valueScore?: number;
    serviceScore?: number;
  };
}

export interface WritingAssistPayload {
  reply: string;
  draft: string;
}

export function truncateAtBoundary(text: string, maxLength: number): string {
  const clean = text.trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  const sliced = clean.slice(0, maxLength);
  const lastPeriod = sliced.lastIndexOf('.');
  if (lastPeriod >= Math.floor(maxLength * 0.65)) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace >= Math.floor(maxLength * 0.65)) {
    return `${sliced.slice(0, lastSpace).trim().replace(/[,;:-]+$/, '')}.`;
  }
  return sliced.trim();
}

export function normalizeWritingAssistPayload(
  raw: { reply?: unknown; draft?: unknown } | null | undefined,
  mode: WritingAssistMode,
): WritingAssistPayload | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const maxLength = WRITING_ASSIST_LIMITS[mode];
  const rawDraft = typeof raw.draft === 'string' ? raw.draft : '';
  const cleanedDraft = rawDraft
    .replace(/^["'`“”]+|["'`“”]+$/g, '')
    .replace(/^(?:draf|draft|hasil|berikut(?:\s+draf(?:nya)?)?)\s*:\s*/i, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleanedDraft.length < 10) {
    return null;
  }

  const draft = truncateAtBoundary(cleanedDraft, maxLength);
  const rawReply = typeof raw.reply === 'string' ? raw.reply.trim() : '';
  const defaultReply =
    mode === 'place-description'
      ? 'Ini draf deskripsi tempat berdasarkan poin yang kamu berikan. Kamu bisa langsung pakai atau minta revisi lagi.'
      : mode === 'review'
        ? 'Ini draf ulasan yang siap kamu pakai atau sesuaikan lagi.'
        : 'Ini draf utas komunitas yang sudah disusun. Kamu bisa revisi gaya bahasanya kapan saja.';

  return {
    reply: truncateAtBoundary(rawReply || defaultReply, 220),
    draft,
  };
}

export function buildWritingAssistSystemInstruction(mode: WritingAssistMode): string {
  const maxLength = WRITING_ASSIST_LIMITS[mode];
  const baseRules =
    'Kamu adalah asisten penulis kreatif berbahasa Indonesia yang natural, jujur, dan ringkas untuk platform pNongki!. ' +
    'Gunakan konteks form dan riwayat percakapan (jika ada) untuk menyusun atau merevisi draf sesuai instruksi terbaru pengguna. ' +
    'Jangan mengarang fakta spesifik seperti alamat, jam buka, atau harga jika tidak disebutkan oleh pengguna atau konteks. ' +
    'Outputkan field `draft` sebagai teks bersih siap tempel TANPA tanda kutip pembungkus, TANPA markdown bintang/heading, dan TANPA kalimat pengantar seperti "Berikut drafnya:". ' +
    `Panjang \`draft\` WAJIB maksimal ${maxLength} karakter. ` +
    'Outputkan field `reply` sebagai 1 kalimat pendek yang ramah menjelaskan hasil draf atau revisi yang dilakukan.';

  if (mode === 'place-description') {
    return (
      `${baseRules} ` +
      'Fokus tugas: menulis DESKRIPSI SINGKAT & SUASANA TEMPAT untuk katalog pNongki! (1 paragraf padat, informatif, menarik, maksimal 350 karakter).'
    );
  }

  if (mode === 'review') {
    return (
      `${baseRules} ` +
      'Fokus tugas: menulis ULASAN PENGUNJUNG dengan sudut pandang orang pertama ("aku"/"saya") yang terasa autentik, jujur, dan selaras dengan rating yang diberikan pengguna (1 sampai 2 paragraf singkat, maksimal 1000 karakter).'
    );
  }

  return (
    `${baseRules} ` +
    'Fokus tugas: menulis UTAS DISKUSI / CERITA KOMUNITAS untuk feed pNongki! yang hangat, komunikatif, enak dibaca di feed sosial, dan boleh ditutup dengan ajakan diskusi ringan atau pertanyaan (maksimal 2000 karakter).'
  );
}

export function buildFallbackWritingDraft(
  mode: WritingAssistMode,
  prompt: string,
  context?: WritingAssistContext,
  currentText?: string,
): WritingAssistPayload {
  const maxLength = WRITING_ASSIST_LIMITS[mode];
  const cleanPrompt = prompt.trim().replace(/[.?!]+$/, '');
  const placeName = context?.placeName?.trim();
  const locationParts = [context?.district?.trim(), context?.city?.trim()].filter(Boolean);
  const locationLabel = locationParts.length > 0 ? ` di ${locationParts.join(', ')}` : '';
  const categories = Array.isArray(context?.categories)
    ? context.categories.map((c) => c.trim()).filter(Boolean)
    : [];
  const categoryLabel = categories.length > 0 ? ` untuk ${categories.join(', ').toLowerCase()}` : '';
  const priceLabel = context?.priceRange?.trim()
    ? ` Kisaran harga ${context.priceRange.trim()}.`
    : '';
  const previousBase = currentText?.trim();

  let draft = '';
  if (mode === 'place-description') {
    const subject = placeName || 'Tempat ini';
    draft = `${subject}${locationLabel} jadi pilihan nyaman${categoryLabel}. ${cleanPrompt.charAt(0).toUpperCase()}${cleanPrompt.slice(1)}.${priceLabel}`;
  } else if (mode === 'review') {
    const target = placeName ? `ke ${placeName}` : 'ke tempat ini';
    const scoreText =
      typeof context?.overallScore === 'number' && Number.isFinite(context.overallScore)
        ? ` Secara keseluruhan aku kasih nilai ${context.overallScore}/5.`
        : '';
    const visitText = context?.visitWith?.trim()
      ? ` Datang ${context.visitWith.trim().toLowerCase()},`
      : '';
    draft = `Pengalaman mampir ${target} cukup berkesan.${visitText} ${cleanPrompt.charAt(0).toUpperCase()}${cleanPrompt.slice(1)}.${scoreText}`;
  } else {
    draft = previousBase
      ? `${previousBase}\n\n${cleanPrompt.charAt(0).toUpperCase()}${cleanPrompt.slice(1)}. Ada yang punya pengalaman atau rekomendasi serupa?`
      : `${cleanPrompt.charAt(0).toUpperCase()}${cleanPrompt.slice(1)}. Buat kamu yang sering nongkrong atau nugas, gimana menurut kalian? Share ceritamu di kolom komentar ya!`;
  }

  return {
    reply:
      'Ini draf cepat yang disusun dari poinmu. Kamu bisa langsung pakai atau tambahkan detail lagi.',
    draft: truncateAtBoundary(draft, maxLength),
  };
}

export type AdminAuditMode = 'place' | 'partnership';
export type AuditRecommendation = 'APPROVE' | 'REVIEW_MANUAL' | 'REJECT';
export type AuditFlagSeverity = 'HIGH' | 'MEDIUM' | 'LOW';

export interface AuditFlag {
  code: string;
  severity: AuditFlagSeverity;
  message: string;
}

export interface AuditDuplicateCandidate {
  placeId: string;
  name: string;
  city: string;
  status: string;
  distanceKm: number | null;
  reason: string;
}

export interface AuditPlaceInput {
  id: string;
  name: string;
  categories: string[];
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  priceRange: string;
  openStatus: string;
  description: string;
  openingHours: unknown;
  facilities: string[];
  recommendedMenu: string;
  menusCount: number;
  menuImagesCount: number;
  hasCoverImage: boolean;
  venuePhotosCount: number;
  contactPhone: string | null;
  instagram: string | null;
  bookingUrl: string | null;
  status: string;
  partnershipStatus: string;
  latestClaim: {
    businessName: string;
    contactPerson: string;
    whatsappNumber: string;
    socialMediaLink: string | null;
    adminNotes: string | null;
    status: string;
  } | null;
}

export interface AuditComparisonCandidate {
  id: string;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  status: string;
}

export interface StructuredAdminAuditPayload {
  recommendation: AuditRecommendation;
  qualityScore: number;
  summary: string;
  flags: AuditFlag[];
  strengths: string[];
  suggestedNote: string;
  duplicates: AuditDuplicateCandidate[];
}

const SUSPICIOUS_AUDIT_PATTERNS: Array<{ regex: RegExp; label: string }> = [
  { regex: /\b(test|testing\d*|dummy|sample|asdf|qwerty|lorem ipsum)\b/i, label: 'indikasi teks percobaan atau placeholder' },
  { regex: /\b(slot\s*gacor|judi\s*online|togel|pinjol\s*ilegal|maxwin)\b/i, label: 'indikasi konten spam atau promosi terlarang' },
  { regex: /(.)\1{5,}/, label: 'pola karakter berulang tidak wajar' },
];

function hasValidAuditCoords(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return false;
  return !(lat === 0 && lng === 0);
}

function normalizePlaceNameForMatch(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripEmDash(text: string): string {
  return text.replace(/\s*—\s*/g, ', ').replace(/\s{2,}/g, ' ').trim();
}

export function findPotentialDuplicatePlaces(
  target: Pick<AuditPlaceInput, 'id' | 'name' | 'city' | 'latitude' | 'longitude'>,
  candidates: AuditComparisonCandidate[],
  limit = 5,
): AuditDuplicateCandidate[] {
  const targetNorm = normalizePlaceNameForMatch(target.name);
  const targetTokens = new Set(targetNorm.split(' ').filter((t) => t.length >= 2));
  const targetCity = target.city.trim().toLowerCase();
  const targetHasCoords = hasValidAuditCoords(target.latitude, target.longitude);

  const matches: Array<{ score: number; item: AuditDuplicateCandidate }> = [];

  for (const other of candidates) {
    if (!other || other.id === target.id) continue;
    const otherNorm = normalizePlaceNameForMatch(other.name);
    const sameCity = other.city.trim().toLowerCase() === targetCity;
    const bothCoordsValid =
      targetHasCoords && hasValidAuditCoords(other.latitude, other.longitude);
    const distanceKm = bothCoordsValid
      ? Number(
          calculateHaversineKm(
            target.latitude,
            target.longitude,
            other.latitude,
            other.longitude,
          ).toFixed(2),
        )
      : null;

    let nameReason = '';
    let score = 0;

    if (targetNorm && targetNorm === otherNorm) {
      nameReason = 'Nama tempat identik';
      score += 60;
    } else if (
      sameCity &&
      targetNorm.length >= 5 &&
      otherNorm.length >= 5 &&
      (targetNorm.includes(otherNorm) || otherNorm.includes(targetNorm))
    ) {
      nameReason = 'Nama tempat sangat mirip';
      score += 40;
    } else if (sameCity && targetTokens.size >= 2) {
      const otherTokens = otherNorm.split(' ').filter((t) => t.length >= 2);
      const overlap = otherTokens.filter((t) => targetTokens.has(t)).length;
      const ratio = otherTokens.length > 0 ? overlap / Math.max(targetTokens.size, otherTokens.length) : 0;
      if (ratio >= 0.75) {
        nameReason = 'Sebagian besar kata nama sama';
        score += 35;
      }
    }

    let distanceReason = '';
    if (distanceKm !== null && distanceKm <= 0.1) {
      distanceReason = `Berjarak ${Math.round(distanceKm * 1000)} m dari koordinat ini`;
      score += 55;
    } else if (distanceKm !== null && distanceKm <= 0.25) {
      distanceReason = `Berjarak ${Math.round(distanceKm * 1000)} m (sangat dekat)`;
      score += 30;
    }

    if (score === 0) continue;

    const reason = [nameReason, distanceReason].filter(Boolean).join(' dan ');
    matches.push({
      score,
      item: {
        placeId: other.id,
        name: other.name,
        city: other.city,
        status: String(other.status || '').toLowerCase(),
        distanceKm,
        reason,
      },
    });
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((m) => m.item);
}

function normalizeAuditRecommendation(raw: unknown): AuditRecommendation {
  const clean = String(raw || '').trim().toUpperCase();
  if (clean === 'APPROVE') return 'APPROVE';
  if (clean === 'REJECT') return 'REJECT';
  return 'REVIEW_MANUAL';
}

function normalizeAuditFlagSeverity(raw: unknown): AuditFlagSeverity {
  const clean = String(raw || '').trim().toUpperCase();
  if (clean === 'HIGH') return 'HIGH';
  if (clean === 'LOW') return 'LOW';
  return 'MEDIUM';
}

export function normalizeAdminAuditPayload(
  raw: Record<string, unknown> | null | undefined,
  duplicates: AuditDuplicateCandidate[] = [],
): StructuredAdminAuditPayload | null {
  if (!raw || typeof raw !== 'object') return null;

  const summary =
    typeof raw.summary === 'string' ? stripEmDash(raw.summary).slice(0, 360) : '';
  if (summary.length < 10) return null;

  const rawScore = Number(raw.qualityScore);
  const qualityScore = Number.isFinite(rawScore)
    ? Math.min(100, Math.max(0, Math.round(rawScore)))
    : 50;

  const rawFlags = Array.isArray(raw.flags) ? raw.flags : [];
  const flags: AuditFlag[] = [];
  const seenCodes = new Set<string>();
  for (const entry of rawFlags) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const message =
      typeof rec.message === 'string' ? stripEmDash(rec.message).slice(0, 200) : '';
    if (!message) continue;
    const rawCode =
      typeof rec.code === 'string' && rec.code.trim()
        ? rec.code.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_').slice(0, 32)
        : `FLAG_${flags.length + 1}`;
    const uniqueKey = `${rawCode}:${message.toLowerCase()}`;
    if (seenCodes.has(uniqueKey)) continue;
    seenCodes.add(uniqueKey);
    flags.push({
      code: rawCode,
      severity: normalizeAuditFlagSeverity(rec.severity),
      message,
    });
    if (flags.length >= 6) break;
  }

  const strengths = normalizeInsightList(raw.strengths, 5).map(stripEmDash);
  const rawNote =
    typeof raw.suggestedNote === 'string' ? stripEmDash(raw.suggestedNote) : '';

  return {
    recommendation: normalizeAuditRecommendation(raw.recommendation),
    qualityScore,
    summary,
    flags,
    strengths,
    suggestedNote: truncateAtBoundary(rawNote, 500),
    duplicates,
  };
}

export function buildAdminAuditSystemInstruction(mode: AdminAuditMode): string {
  const focus =
    mode === 'partnership'
      ? 'Fokus utama adalah audit pengajuan KEMITRAAN / KLAIM BISNIS (verifikasi kelengkapan data PIC, kontak WhatsApp, bukti usaha/tautan sosial media, kesesuaian dengan tempat terdaftar, serta potensi duplikat).'
      : 'Fokus utama adalah audit pengajuan TEMPAT BARU (kelengkapan identitas, alamat, koordinat, jam operasional, fasilitas, foto, deskripsi, deteksi teks spam/testing, serta potensi duplikat).';

  return (
    'Kamu adalah asisten kurasi dan moderasi untuk tim Admin pNongki! di Indonesia. ' +
    `${focus} ` +
    'Nilai HANYA berdasarkan data JSON pengajuan dan daftar potentialDuplicates dari database. ' +
    'Jangan mengarang bukti, dokumen, atau temuan yang tidak ada di data. ' +
    'Jangan gunakan karakter em dash (—). ' +
    'Pilih recommendation: APPROVE (data lengkap, kredibel, tanpa risiko berarti), REVIEW_MANUAL (ada kekurangan minor, potensi duplikat, atau perlu verifikasi manual), atau REJECT (spam, data palsu/testing, atau tidak layak tayang). ' +
    'Hitung qualityScore (0-100) berdasarkan kelengkapan dan kewajaran data. ' +
    'Tulis summary ringkas (1-2 kalimat), flags (risiko atau kekurangan spesifik, severity HIGH/MEDIUM/LOW), strengths (poin data yang sudah baik), dan suggestedNote (maks. 450 karakter, bahasa sopan untuk notifikasi pengaju).'
  );
}

export function buildFallbackAdminAudit(
  input: AuditPlaceInput,
  mode: AdminAuditMode,
  duplicates: AuditDuplicateCandidate[] = [],
): StructuredAdminAuditPayload {
  let score = 0;
  const flags: AuditFlag[] = [];
  const strengths: string[] = [];

  const cleanName = input.name.trim();
  const cleanAddress = input.address.trim();
  const cleanDesc = input.description.trim();
  const totalPhotos = (input.hasCoverImage ? 1 : 0) + input.venuePhotosCount;

  if (cleanName.length >= 3) {
    score += 10;
  } else {
    flags.push({
      code: 'SHORT_NAME',
      severity: 'HIGH',
      message: 'Nama tempat terlalu pendek atau belum jelas.',
    });
  }

  if (input.categories.length > 0) {
    score += 10;
    strengths.push(`Kategori sudah dipilih (${input.categories.join(', ')}).`);
  } else {
    flags.push({
      code: 'MISSING_CATEGORY',
      severity: 'MEDIUM',
      message: 'Belum ada kategori utama yang dipilih.',
    });
  }

  if (cleanAddress.length >= 10 && input.city.trim().length > 0) {
    score += 10;
    strengths.push('Alamat lengkap dan kota terisi.');
  } else {
    flags.push({
      code: 'SHORT_ADDRESS',
      severity: 'MEDIUM',
      message: 'Alamat masih terlalu singkat untuk diverifikasi.',
    });
  }

  if (hasValidAuditCoords(input.latitude, input.longitude)) {
    score += 15;
    strengths.push('Titik koordinat peta tersedia.');
  } else {
    flags.push({
      code: 'MISSING_COORDS',
      severity: 'HIGH',
      message: 'Koordinat lokasi belum valid atau masih kosong.',
    });
  }

  if (cleanDesc.length >= 30) {
    score += 10;
    strengths.push('Deskripsi suasana tempat cukup informatif.');
  } else {
    flags.push({
      code: 'SHORT_DESCRIPTION',
      severity: 'LOW',
      message: 'Deskripsi masih singkat; pertimbangkan meminta detail suasana.',
    });
  }

  const hasHours =
    input.openStatus.trim().length > 0 ||
    (input.openingHours !== null &&
      input.openingHours !== undefined &&
      Object.keys(input.openingHours as Record<string, unknown>).length > 0);
  if (hasHours) {
    score += 10;
  } else {
    flags.push({
      code: 'MISSING_HOURS',
      severity: 'LOW',
      message: 'Jam operasional belum tercantum.',
    });
  }

  if (input.facilities.length > 0) {
    score += 10;
    strengths.push(`${input.facilities.length} fasilitas terdaftar.`);
  } else {
    flags.push({
      code: 'MISSING_FACILITIES',
      severity: 'LOW',
      message: 'Daftar fasilitas masih kosong.',
    });
  }

  if (totalPhotos > 0) {
    score += 15;
    strengths.push(`${totalPhotos} foto tempat dilampirkan.`);
  } else {
    flags.push({
      code: 'MISSING_PHOTO',
      severity: 'HIGH',
      message: 'Belum ada foto sampul atau foto suasana tempat.',
    });
  }

  if (
    input.menusCount > 0 ||
    input.menuImagesCount > 0 ||
    input.recommendedMenu.trim().length > 0
  ) {
    score += 5;
  }

  if (
    (input.contactPhone && input.contactPhone.trim()) ||
    (input.instagram && input.instagram.trim())
  ) {
    score += 5;
  }

  const combinedText = [cleanName, cleanDesc, cleanAddress].join(' ');
  const suspiciousMatch = SUSPICIOUS_AUDIT_PATTERNS.find((p) =>
    p.regex.test(combinedText),
  );
  if (suspiciousMatch) {
    flags.push({
      code: 'SUSPICIOUS_TEXT',
      severity: 'HIGH',
      message: `Ditemukan ${suspiciousMatch.label} pada teks pengajuan.`,
    });
  }

  if (duplicates.length > 0) {
    const closest = duplicates[0];
    const isStrongDup =
      (closest.distanceKm !== null && closest.distanceKm <= 0.1) ||
      closest.reason.toLowerCase().includes('identik');
    flags.push({
      code: 'POTENTIAL_DUPLICATE',
      severity: isStrongDup ? 'HIGH' : 'MEDIUM',
      message: `Potensi duplikat dengan "${closest.name}" (${closest.reason}).`,
    });
  }

  if (mode === 'partnership') {
    if (!input.latestClaim) {
      flags.push({
        code: 'MISSING_CLAIM',
        severity: 'HIGH',
        message: 'Tidak ditemukan berkas klaim kemitraan untuk diverifikasi.',
      });
      score = Math.max(0, score - 20);
    } else {
      if (
        !input.latestClaim.contactPerson.trim() ||
        !input.latestClaim.whatsappNumber.trim()
      ) {
        flags.push({
          code: 'MISSING_PIC_CONTACT',
          severity: 'HIGH',
          message: 'Nama PIC atau nomor WhatsApp pada klaim belum lengkap.',
        });
      }
      const hasProofLink =
        Boolean(input.latestClaim.socialMediaLink?.trim()) ||
        /https?:\/\//i.test(input.latestClaim.adminNotes || '');
      if (!hasProofLink) {
        flags.push({
          code: 'MISSING_PROOF',
          severity: 'MEDIUM',
          message: 'Belum ada tautan sosial media atau berkas bukti kepemilikan.',
        });
      } else {
        strengths.push('Tautan atau berkas bukti kemitraan tersedia.');
      }
    }
  }

  const qualityScore = Math.min(100, Math.max(0, Math.round(score)));
  const hasHigh = flags.some((f) => f.severity === 'HIGH');
  const hasMedium = flags.some((f) => f.severity === 'MEDIUM');

  let recommendation: AuditRecommendation = 'APPROVE';
  if (suspiciousMatch) {
    recommendation = 'REJECT';
  } else if (hasHigh || hasMedium || qualityScore < 75) {
    recommendation = 'REVIEW_MANUAL';
  }

  const summary =
    recommendation === 'APPROVE'
      ? `Data "${cleanName}" lengkap (skor ${qualityScore}/100) tanpa indikasi duplikat atau teks mencurigakan.`
      : recommendation === 'REJECT'
        ? `Pengajuan "${cleanName}" terdeteksi memiliki indikasi spam atau data percobaan (skor ${qualityScore}/100). Disarankan ditolak.`
        : `Pengajuan "${cleanName}" memperoleh skor kelengkapan ${qualityScore}/100 dan perlu pemeriksaan manual pada ${flags.length} catatan.`;

  const suggestedNote =
    recommendation === 'APPROVE'
      ? mode === 'partnership'
        ? 'Berkas kemitraan dan data tempat sudah lengkap. Pengajuan diterima dan status mitra diaktifkan.'
        : 'Data tempat, lokasi, dan foto sudah lengkap serta sesuai ketentuan. Tempat telah disetujui dan tayang di pNongki!.'
      : recommendation === 'REJECT'
        ? 'Pengajuan belum dapat disetujui karena mengandung teks percobaan atau informasi yang tidak sesuai. Silakan ajukan ulang dengan data asli yang lengkap.'
        : `Mohon lengkapi atau perjelas beberapa hal berikut sebelum pengajuan disetujui: ${flags
            .slice(0, 2)
            .map((f) => f.message.replace(/\.$/, ''))
            .join('; ')}.`;

  return {
    recommendation,
    qualityScore,
    summary,
    flags: flags.slice(0, 6),
    strengths: strengths.slice(0, 5),
    suggestedNote: truncateAtBoundary(suggestedNote, 500),
    duplicates,
  };
}

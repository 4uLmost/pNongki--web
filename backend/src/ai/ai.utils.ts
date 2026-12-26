import type { PublicPlaceItem } from '../places/places.service.js';
import { matchesFacilities } from '../places/places.utils.js';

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
    summary: `Menampilkan ${top.length} spot terbaik dari katalog database (${topNames}) berdasarkan kecocokan kata kunci, fasilitas, rating, dan jarak dari lokasi Anda.`,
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

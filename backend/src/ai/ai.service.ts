import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PartnershipStatus, PlaceStatus, Prisma } from '@prisma/client';
import type { PublicPlaceItem } from '../places/places.service.js';
import {
  DEFAULT_ORIGIN_LAT,
  DEFAULT_ORIGIN_LNG,
  calculateHaversineKm,
  isPlace24Hours,
  isPlaceOpenNow,
} from '../places/places.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AI_CACHE_TTL_MS,
  type GroundedAiRecommendation,
  type RawAiRecommendationItem,
  buildFallbackRecommendations,
  normalizePromptCacheKey,
  toCompactPromptCandidate,
  validateAndHydrateAiRecommendations,
} from './ai.utils.js';
import { RecommendPlacesDto } from './dto/recommend-places.dto.js';
import {
  GEMINI_CLIENT_ADAPTER,
  GEMINI_SCHEMA_TYPES,
  type GeminiClientPort,
} from './gemini.adapter.js';

interface GeminiRecommendPayload {
  summary?: string;
  recommendations?: RawAiRecommendationItem[];
}

export interface AiRecommendResponse {
  prompt: string;
  summary: string;
  recommendations: GroundedAiRecommendation[];
  meta: {
    source: 'gemini' | 'fallback';
    model: string;
    cached: boolean;
    totalCandidates: number;
    origin: {
      latitude: number;
      longitude: number;
      isDefault: boolean;
    };
    fallbackReason?: string;
  };
}

const RECOMMEND_RESPONSE_SCHEMA = {
  type: GEMINI_SCHEMA_TYPES.OBJECT,
  properties: {
    summary: {
      type: GEMINI_SCHEMA_TYPES.STRING,
      description: 'Ringkasan singkat rekomendasi berbahasa Indonesia yang ramah dan faktual',
    },
    recommendations: {
      type: GEMINI_SCHEMA_TYPES.ARRAY,
      items: {
        type: GEMINI_SCHEMA_TYPES.OBJECT,
        properties: {
          placeId: {
            type: GEMINI_SCHEMA_TYPES.STRING,
            description: 'ID tempat persis dari daftar kandidat yang diberikan',
          },
          matchScore: {
            type: GEMINI_SCHEMA_TYPES.NUMBER,
            description: 'Skor kecocokan 0-100',
          },
          reason: {
            type: GEMINI_SCHEMA_TYPES.STRING,
            description: 'Alasan personal 1 kalimat berbahasa Indonesia mengapa tempat ini cocok',
          },
          matchedHighlights: {
            type: GEMINI_SCHEMA_TYPES.ARRAY,
            items: { type: GEMINI_SCHEMA_TYPES.STRING },
            description: 'Maksimal 3 keunggulan utama yang relevan dengan prompt',
          },
        },
        required: ['placeId', 'matchScore', 'reason', 'matchedHighlights'],
      },
    },
  },
  required: ['summary', 'recommendations'],
};

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Inject(GEMINI_CLIENT_ADAPTER)
    private readonly geminiAdapter: GeminiClientPort,
    @Inject(ConfigService) private readonly configService: ConfigService,
  ) {}

  async recommendPlaces(dto: RecommendPlacesDto): Promise<AiRecommendResponse> {
    if ((dto.latitude !== undefined) !== (dto.longitude !== undefined)) {
      throw new BadRequestException(
        'Parameter latitude dan longitude harus dikirim bersamaan.',
      );
    }

    const originLat = dto.latitude ?? DEFAULT_ORIGIN_LAT;
    const originLng = dto.longitude ?? DEFAULT_ORIGIN_LNG;
    const isDefaultOrigin = dto.latitude === undefined;
    const cacheKey = normalizePromptCacheKey(
      dto.prompt,
      dto.city,
      originLat,
      originLng,
    );

    const cached = await this.cacheManager.get<AiRecommendResponse>(cacheKey);
    if (cached) {
      return {
        ...cached,
        meta: {
          ...cached.meta,
          cached: true,
        },
      };
    }

    const where: Prisma.PlaceWhereInput = {
      status: PlaceStatus.APPROVED,
    };
    const cityFilter = (dto.city || '').trim();
    if (cityFilter) {
      where.OR = [
        { city: { contains: cityFilter, mode: 'insensitive' } },
        { address: { contains: cityFilter, mode: 'insensitive' } },
      ];
    }

    const rows = await this.prisma.place.findMany({
      where,
      include: { detail: true },
    });

    const candidates: PublicPlaceItem[] = rows
      .filter((place) => place.status === PlaceStatus.APPROVED)
      .map((place) => {
        const detail = place.detail;
        const facilities = Array.isArray(detail?.facilities) ? detail.facilities : [];
        const openStatus = place.openStatus || '';
        const openingHours = detail?.openingHours ?? null;
        const isPartner =
          Boolean(place.isPartner) &&
          place.partnershipStatus === PartnershipStatus.APPROVED;
        const coverImageUrl = place.coverImageUrl || '';
        const priceRange = place.priceRange || '';
        const recommendedMenu = detail?.recommendedMenu || '';
        const bookingUrl = detail?.bookingUrl ?? null;
        const menus = Array.isArray(detail?.menus) ? detail.menus : [];
        const menuImages = Array.isArray(detail?.menuImages) ? detail.menuImages : [];
        const venuePhotos = Array.isArray(detail?.venuePhotos) ? detail.venuePhotos : [];
        const contactPhone = detail?.contactPhone ?? null;
        const instagram = detail?.instagram ?? null;
        const createdAtIso =
          place.createdAt instanceof Date
            ? place.createdAt.toISOString()
            : new Date(place.createdAt).toISOString();
        const distanceKm = calculateHaversineKm(
          originLat,
          originLng,
          place.latitude,
          place.longitude,
        );

        return {
          id: place.id,
          slug: place.slug ?? null,
          name: place.name,
          category: String(place.category).toLowerCase(),
          address: place.address,
          city: place.city,
          latitude: place.latitude,
          longitude: place.longitude,
          coverImageUrl,
          cover_image_url: coverImageUrl,
          imageUrl: coverImageUrl,
          rating: Number(place.rating) || 0,
          reviewCount: Number(place.reviewCount) || 0,
          review_count: Number(place.reviewCount) || 0,
          priceRange,
          price_range: priceRange,
          openStatus,
          open_status: openStatus,
          isOpenNow: isPlaceOpenNow(openStatus, openingHours),
          is24Hours: isPlace24Hours(openStatus),
          distanceKm,
          facilities,
          recommendedMenu,
          recommended_menu: recommendedMenu,
          bookingUrl,
          booking_url: bookingUrl,
          isPartner,
          is_partner: isPartner,
          partnershipStatus: String(place.partnershipStatus).toLowerCase(),
          partnership_status: String(place.partnershipStatus).toLowerCase(),
          status: String(place.status).toLowerCase(),
          description: detail?.description || '',
          openingHours,
          opening_hours: openingHours,
          menus,
          menuImages,
          menu_images: menuImages,
          venuePhotos,
          venue_photos: venuePhotos,
          contactPhone,
          contact_phone: contactPhone,
          instagram,
          addedById: place.addedById ?? null,
          added_by: place.addedById ?? null,
          ownerId: place.ownerId ?? null,
          owner_id: place.ownerId ?? null,
          createdAt: createdAtIso,
          created_at: createdAtIso,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    if (candidates.length === 0) {
      return {
        prompt: dto.prompt,
        summary: cityFilter
          ? `Belum ditemukan spot terverifikasi di area ${cityFilter}.`
          : 'Belum ada spot terverifikasi yang tersedia saat ini.',
        recommendations: [],
        meta: {
          source: 'fallback',
          model: this.geminiAdapter.getModelName(),
          cached: false,
          totalCandidates: 0,
          origin: {
            latitude: originLat,
            longitude: originLng,
            isDefault: isDefaultOrigin,
          },
          fallbackReason: 'Tidak ada kandidat tempat berstatus APPROVED.',
        },
      };
    }

    const candidateMap = new Map(candidates.map((item) => [item.id, item]));
    const compactCandidates = candidates.slice(0, 40).map(toCompactPromptCandidate);

    let source: 'gemini' | 'fallback' = 'fallback';
    let summary = '';
    let recommendations: GroundedAiRecommendation[] = [];
    let fallbackReason: string | undefined;

    if (this.geminiAdapter.isConfigured()) {
      try {
        const systemInstruction =
          'Kamu adalah asisten kurasi tempat nongkrong, kafe nugas, spot olahraga, dan fasilitas publik pNongki! di Indonesia. ' +
          'Pilih 3 sampai 5 placeId terbaik HANYA dari daftar kandidat JSON yang diberikan. ' +
          'Jangan pernah mengarang placeId, harga, atau fasilitas di luar data kandidat. ' +
          'Berikan ringkasan singkat dan alasan personal berbahasa Indonesia yang natural.';

        const userPrompt = JSON.stringify({
          userRequest: dto.prompt,
          cityFilter: cityFilter || null,
          candidates: compactCandidates,
        });

        const payload =
          await this.geminiAdapter.generateStructuredJson<GeminiRecommendPayload>({
            systemInstruction,
            prompt: userPrompt,
            responseSchema: RECOMMEND_RESPONSE_SCHEMA,
            timeoutMs: Number(this.configService.get('AI_TIMEOUT_MS')) || 12_000,
          });

        const validated = validateAndHydrateAiRecommendations(
          payload?.recommendations || [],
          candidateMap,
          5,
        );

        if (validated.length > 0) {
          source = 'gemini';
          recommendations = validated;
          summary =
            typeof payload?.summary === 'string' && payload.summary.trim().length > 0
              ? payload.summary.trim()
              : `Ditemukan ${validated.length} spot terbaik yang sesuai dengan kebutuhan Anda.`;
        } else {
          fallbackReason = 'Hasil Gemini tidak berisi placeId yang valid di database.';
        }
      } catch (error) {
        fallbackReason =
          error instanceof Error ? error.message : 'Layanan Gemini sedang tidak tersedia.';
        this.logger.warn(`Mengaktifkan fallback pencarian AI: ${fallbackReason}`);
      }
    } else {
      fallbackReason = 'Kunci API Gemini belum dikonfigurasi pada server.';
    }

    if (source === 'fallback') {
      const fallback = buildFallbackRecommendations(dto.prompt, candidates, 4);
      summary = fallback.summary;
      recommendations = fallback.recommendations;
    }

    const result: AiRecommendResponse = {
      prompt: dto.prompt,
      summary,
      recommendations,
      meta: {
        source,
        model: this.geminiAdapter.getModelName(),
        cached: false,
        totalCandidates: candidates.length,
        origin: {
          latitude: originLat,
          longitude: originLng,
          isDefault: isDefaultOrigin,
        },
        ...(fallbackReason ? { fallbackReason } : {}),
      },
    };

    const ttlMs = source === 'gemini' ? AI_CACHE_TTL_MS : 30_000;
    await this.cacheManager.set(cacheKey, result, ttlMs);

    return result;
  }
}

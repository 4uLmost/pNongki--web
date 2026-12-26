import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PartnershipStatus, PlaceStatus, Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import type { PublicPlaceItem } from '../places/places.service.js';
import {
  DEFAULT_ORIGIN_LAT,
  DEFAULT_ORIGIN_LNG,
  assertOwnerOrAdmin,
  calculateHaversineKm,
  isPlace24Hours,
  isPlaceOpenNow,
  resolvePlaceCategories,
  resolvePlaceWhere,
} from '../places/places.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AI_CACHE_TTL_MS,
  AI_INSIGHT_COOLDOWN_MS,
  MAX_INSIGHT_REVIEWS,
  WRITING_ASSIST_LIMITS,
  type AdminAuditMode,
  type GroundedAiRecommendation,
  type RawAiRecommendationItem,
  type ReviewInsightSentiment,
  type StoredReviewInsightCache,
  type StructuredAdminAuditPayload,
  type WritingAssistMode,
  buildAdminAuditSystemInstruction,
  buildFallbackAdminAudit,
  buildFallbackRecommendations,
  buildFallbackReviewInsight,
  buildFallbackWritingDraft,
  buildWritingAssistSystemInstruction,
  findPotentialDuplicatePlaces,
  normalizeAdminAuditPayload,
  normalizePromptCacheKey,
  normalizeReviewInsightPayload,
  normalizeWritingAssistPayload,
  parseCachedReviewInsight,
  toCompactPromptCandidate,
  validateAndHydrateAiRecommendations,
} from './ai.utils.js';
import { AdminAuditDto } from './dto/admin-audit.dto.js';
import { PlaceReviewInsightDto } from './dto/place-review-insight.dto.js';
import { RecommendPlacesDto } from './dto/recommend-places.dto.js';
import { WritingAssistantDto } from './dto/writing-assistant.dto.js';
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

const REVIEW_INSIGHT_RESPONSE_SCHEMA = {
  type: GEMINI_SCHEMA_TYPES.OBJECT,
  properties: {
    overallSentiment: {
      type: GEMINI_SCHEMA_TYPES.STRING,
      enum: ['POSITIF', 'CAMPURAN', 'NEGATIF'],
      description: 'Sentimen keseluruhan dari kumpulan ulasan pengunjung',
    },
    summary: {
      type: GEMINI_SCHEMA_TYPES.STRING,
      description: 'Ringkasan analisis ulasan dalam 2 sampai 3 kalimat bahasa Indonesia',
    },
    strengths: {
      type: GEMINI_SCHEMA_TYPES.ARRAY,
      items: { type: GEMINI_SCHEMA_TYPES.STRING },
      description: 'Daftar 2 hingga 5 kekuatan utama yang sering dipuji pengunjung',
    },
    weaknesses: {
      type: GEMINI_SCHEMA_TYPES.ARRAY,
      items: { type: GEMINI_SCHEMA_TYPES.STRING },
      description: 'Daftar 0 hingga 5 keluhan atau aspek yang perlu ditingkatkan',
    },
    actionItems: {
      type: GEMINI_SCHEMA_TYPES.ARRAY,
      items: { type: GEMINI_SCHEMA_TYPES.STRING },
      description: 'Daftar 2 hingga 4 langkah perbaikan konkrit bagi pemilik tempat',
    },
  },
  required: ['overallSentiment', 'summary', 'strengths', 'weaknesses', 'actionItems'],
};

const WRITING_ASSIST_RESPONSE_SCHEMA = {
  type: GEMINI_SCHEMA_TYPES.OBJECT,
  properties: {
    reply: {
      type: GEMINI_SCHEMA_TYPES.STRING,
      description: '1 kalimat singkat ramah menjelaskan draf atau revisi yang dibuat',
    },
    draft: {
      type: GEMINI_SCHEMA_TYPES.STRING,
      description: 'Teks draf bersih siap tempel ke form tanpa tanda kutip atau awalan',
    },
  },
  required: ['reply', 'draft'],
};

const ADMIN_AUDIT_RESPONSE_SCHEMA = {
  type: GEMINI_SCHEMA_TYPES.OBJECT,
  properties: {
    recommendation: {
      type: GEMINI_SCHEMA_TYPES.STRING,
      enum: ['APPROVE', 'REVIEW_MANUAL', 'REJECT'],
      description: 'Rekomendasi awal moderasi untuk Admin',
    },
    qualityScore: {
      type: GEMINI_SCHEMA_TYPES.NUMBER,
      description: 'Skor kelengkapan dan kelayakan data 0 sampai 100',
    },
    summary: {
      type: GEMINI_SCHEMA_TYPES.STRING,
      description: 'Ringkasan hasil audit 1-2 kalimat bahasa Indonesia tanpa em dash',
    },
    flags: {
      type: GEMINI_SCHEMA_TYPES.ARRAY,
      items: {
        type: GEMINI_SCHEMA_TYPES.OBJECT,
        properties: {
          code: { type: GEMINI_SCHEMA_TYPES.STRING },
          severity: {
            type: GEMINI_SCHEMA_TYPES.STRING,
            enum: ['HIGH', 'MEDIUM', 'LOW'],
          },
          message: { type: GEMINI_SCHEMA_TYPES.STRING },
        },
        required: ['code', 'severity', 'message'],
      },
    },
    strengths: {
      type: GEMINI_SCHEMA_TYPES.ARRAY,
      items: { type: GEMINI_SCHEMA_TYPES.STRING },
    },
    suggestedNote: {
      type: GEMINI_SCHEMA_TYPES.STRING,
      description: 'Draf catatan moderasi sopan untuk pengaju, maks 450 karakter',
    },
  },
  required: [
    'recommendation',
    'qualityScore',
    'summary',
    'flags',
    'strengths',
    'suggestedNote',
  ],
};

export interface AiAdminAuditResponse extends StructuredAdminAuditPayload {
  placeId: string;
  mode: AdminAuditMode;
  meta: {
    source: 'gemini' | 'fallback';
    model: string;
    analyzedAt: string;
    fallbackReason?: string;
  };
}

export interface AiWritingAssistResponse {
  mode: WritingAssistMode;
  reply: string;
  draft: string;
  meta: {
    source: 'gemini' | 'fallback';
    model: string;
    maxLength: number;
    fallbackReason?: string;
  };
}

export interface AiReviewInsightResponse {
  placeId: string;
  overallSentiment: ReviewInsightSentiment;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  actionItems: string[];
  meta: {
    source: 'gemini' | 'fallback';
    model: string;
    cached: boolean;
    analyzedReviewCount: number;
    totalReviews: number;
    updatedAt: string | null;
    cooldownSeconds: number;
    cooldownRemainingSec: number;
    fallbackReason?: string;
  };
}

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

        const resolvedCategories = resolvePlaceCategories(
          place.categories,
          place.category,
        ).map((c) => String(c).toLowerCase());

        return {
          id: place.id,
          slug: place.slug ?? null,
          name: place.name,
          category: resolvedCategories[0] || String(place.category).toLowerCase(),
          categories: resolvedCategories,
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
          fallbackReason: 'Belum ada tempat yang tersedia untuk direkomendasikan.',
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
          fallbackReason = 'Menampilkan rekomendasi cepat karena hasil asisten AI belum sesuai.';
        }
      } catch (error) {
        const rawErr =
          error instanceof Error ? error.message : 'Layanan asisten AI sedang sibuk.';
        this.logger.warn(`Mengaktifkan fallback pencarian AI: ${rawErr}`);
        fallbackReason = 'Menampilkan rekomendasi cepat karena asisten AI sedang sibuk.';
      }
    } else {
      fallbackReason = 'Menampilkan rekomendasi cepat karena asisten AI sedang tidak aktif.';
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

  async generatePlaceReviewInsight(
    idOrSlug: string,
    actor: AuthenticatedUser,
    dto: PlaceReviewInsightDto = {},
  ): Promise<AiReviewInsightResponse> {
    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      select: {
        id: true,
        name: true,
        category: true,
        ownerId: true,
        aiInsightJson: true,
        aiInsightUpdatedAt: true,
      },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    assertOwnerOrAdmin(
      place,
      actor,
      'Anda tidak berwenang mengakses AI Review Insight tempat ini.',
    );

    const [totalReviews, latestReviews] = await Promise.all([
      this.prisma.rating.count({ where: { placeId: place.id } }),
      this.prisma.rating.findMany({
        where: { placeId: place.id },
        select: {
          id: true,
          score: true,
          reviewText: true,
          visitWith: true,
          facilityScore: true,
          atmosphereScore: true,
          valueScore: true,
          serviceScore: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: MAX_INSIGHT_REVIEWS,
      }),
    ]);

    const latestReviewCreatedAt = latestReviews[0]?.createdAt
      ? latestReviews[0].createdAt instanceof Date
        ? latestReviews[0].createdAt.toISOString()
        : new Date(latestReviews[0].createdAt).toISOString()
      : null;

    if (latestReviews.length === 0) {
      const emptyInsight = buildFallbackReviewInsight(place.name, []);
      return {
        placeId: place.id,
        ...emptyInsight,
        meta: {
          source: 'fallback',
          model: this.geminiAdapter.getModelName(),
          cached: false,
          analyzedReviewCount: 0,
          totalReviews: 0,
          updatedAt: null,
          cooldownSeconds: Math.round(AI_INSIGHT_COOLDOWN_MS / 1000),
          cooldownRemainingSec: 0,
        },
      };
    }

    const cached = parseCachedReviewInsight(place.aiInsightJson);
    const updatedAtDate =
      place.aiInsightUpdatedAt instanceof Date
        ? place.aiInsightUpdatedAt
        : place.aiInsightUpdatedAt
          ? new Date(place.aiInsightUpdatedAt)
          : null;
    const updatedAtIso =
      updatedAtDate && !Number.isNaN(updatedAtDate.getTime())
        ? updatedAtDate.toISOString()
        : null;

    const hasNewReviews =
      !cached ||
      cached.totalReviewsAtGeneration !== totalReviews ||
      cached.latestReviewCreatedAt !== latestReviewCreatedAt;

    const elapsedMs = updatedAtDate ? Date.now() - updatedAtDate.getTime() : Infinity;
    const cooldownRemainingSec =
      elapsedMs < AI_INSIGHT_COOLDOWN_MS
        ? Math.max(1, Math.ceil((AI_INSIGHT_COOLDOWN_MS - elapsedMs) / 1000))
        : 0;

    if (!dto.forceRefresh && cached && !hasNewReviews) {
      return {
        placeId: place.id,
        overallSentiment: cached.overallSentiment,
        summary: cached.summary,
        strengths: cached.strengths,
        weaknesses: cached.weaknesses,
        actionItems: cached.actionItems,
        meta: {
          source: cached.source,
          model: cached.model,
          cached: true,
          analyzedReviewCount: cached.analyzedReviewCount,
          totalReviews,
          updatedAt: updatedAtIso,
          cooldownSeconds: Math.round(AI_INSIGHT_COOLDOWN_MS / 1000),
          cooldownRemainingSec,
        },
      };
    }

    if (dto.forceRefresh && cached && !hasNewReviews && cooldownRemainingSec > 0) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'Too Many Requests',
          message: `Mohon tunggu ${cooldownRemainingSec} detik sebelum melakukan analisis ulang.`,
          cooldownRemainingSec,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    let source: 'gemini' | 'fallback' = 'fallback';
    let parsedInsight = buildFallbackReviewInsight(place.name, latestReviews);
    let fallbackReason: string | undefined;

    if (this.geminiAdapter.isConfigured()) {
      try {
        const systemInstruction =
          'Kamu adalah konsultan analitik pengalaman pelanggan untuk pemilik kafe dan spot komunitas pNongki! di Indonesia. ' +
          'Analisis maksimal 30 ulasan terbaru secara objektif dalam bahasa Indonesia yang ringkas dan dapat ditindaklanjuti. ' +
          'Kelompokkan kekuatan, kelemahan, dan rekomendasi aksi hanya berdasarkan fakta di ulasan.';

        const compactReviews = latestReviews.map((review) => ({
          score: review.score,
          text: (review.reviewText || '').slice(0, 280),
          visitWith: review.visitWith ?? null,
          facilityScore: review.facilityScore ?? null,
          atmosphereScore: review.atmosphereScore ?? null,
          valueScore: review.valueScore ?? null,
          serviceScore: review.serviceScore ?? null,
        }));

        const rawPayload =
          await this.geminiAdapter.generateStructuredJson<Record<string, unknown>>({
            systemInstruction,
            prompt: JSON.stringify({
              placeName: place.name,
              category: place.category,
              totalReviews,
              analyzedCount: compactReviews.length,
              reviews: compactReviews,
            }),
            responseSchema: REVIEW_INSIGHT_RESPONSE_SCHEMA,
            timeoutMs: Number(this.configService.get('AI_TIMEOUT_MS')) || 12_000,
          });

        const normalized = normalizeReviewInsightPayload(rawPayload);
        if (normalized) {
          source = 'gemini';
          parsedInsight = normalized;
        } else {
          fallbackReason = 'Menampilkan ringkasan cepat karena hasil analisis AI belum lengkap.';
        }
      } catch (error) {
        const rawErr =
          error instanceof Error ? error.message : 'Layanan asisten AI sedang sibuk.';
        this.logger.warn(
          `Mengaktifkan fallback AI Review Insight (${place.id}): ${rawErr}`,
        );
        fallbackReason = 'Menampilkan ringkasan cepat karena asisten AI sedang sibuk.';
      }
    } else {
      fallbackReason = 'Menampilkan ringkasan cepat karena asisten AI sedang tidak aktif.';
    }

    const modelName = this.geminiAdapter.getModelName();
    let finalUpdatedAtIso = updatedAtIso;

    if (source === 'gemini') {
      const now = new Date();
      const cachePayload: StoredReviewInsightCache = {
        ...parsedInsight,
        analyzedReviewCount: latestReviews.length,
        totalReviewsAtGeneration: totalReviews,
        latestReviewCreatedAt,
        source,
        model: modelName,
      };
      await this.prisma.place.update({
        where: { id: place.id },
        data: {
          aiInsightJson: cachePayload as unknown as Prisma.InputJsonValue,
          aiInsightUpdatedAt: now,
        },
      });
      finalUpdatedAtIso = now.toISOString();
    }

    return {
      placeId: place.id,
      ...parsedInsight,
      meta: {
        source,
        model: modelName,
        cached: false,
        analyzedReviewCount: latestReviews.length,
        totalReviews,
        updatedAt: finalUpdatedAtIso,
        cooldownSeconds: Math.round(AI_INSIGHT_COOLDOWN_MS / 1000),
        cooldownRemainingSec:
          source === 'gemini' ? Math.round(AI_INSIGHT_COOLDOWN_MS / 1000) : 0,
        ...(fallbackReason ? { fallbackReason } : {}),
      },
    };
  }

  async assistWriting(
    mode: WritingAssistMode,
    dto: WritingAssistantDto,
  ): Promise<AiWritingAssistResponse> {
    const maxLength = WRITING_ASSIST_LIMITS[mode];
    const modelName = this.geminiAdapter.getModelName();
    const recentHistory = Array.isArray(dto.history)
      ? dto.history.slice(-8).map((msg) => ({
          role: msg.role,
          content: msg.content.trim().slice(0, maxLength),
        }))
      : [];

    let source: 'gemini' | 'fallback' = 'fallback';
    let payload = buildFallbackWritingDraft(
      mode,
      dto.prompt,
      dto.context,
      dto.currentText,
    );
    let fallbackReason: string | undefined;

    if (this.geminiAdapter.isConfigured()) {
      try {
        const rawPayload = await this.geminiAdapter.generateStructuredJson<{
          reply?: unknown;
          draft?: unknown;
        }>({
          systemInstruction: buildWritingAssistSystemInstruction(mode),
          prompt: JSON.stringify({
            mode,
            maxLength,
            context: dto.context ?? {},
            currentText: dto.currentText?.trim() || null,
            conversationHistory: recentHistory,
            latestInstruction: dto.prompt.trim(),
          }),
          responseSchema: WRITING_ASSIST_RESPONSE_SCHEMA,
          timeoutMs: Number(this.configService.get('AI_TIMEOUT_MS')) || 12_000,
          temperature: 0.6,
        });

        const normalized = normalizeWritingAssistPayload(rawPayload, mode);
        if (normalized) {
          source = 'gemini';
          payload = normalized;
        } else {
          fallbackReason = 'Menampilkan draf cepat karena hasil AI belum lengkap.';
        }
      } catch (error) {
        const rawErr =
          error instanceof Error ? error.message : 'Layanan asisten AI sedang sibuk.';
        this.logger.warn(`Mengaktifkan fallback AI Writing (${mode}): ${rawErr}`);
        fallbackReason = 'Menampilkan draf cepat karena asisten AI sedang sibuk.';
      }
    } else {
      fallbackReason = 'Menampilkan draf cepat karena asisten AI sedang tidak aktif.';
    }

    return {
      mode,
      reply: payload.reply,
      draft: payload.draft,
      meta: {
        source,
        model: modelName,
        maxLength,
        ...(fallbackReason ? { fallbackReason } : {}),
      },
    };
  }

  async auditPlaceSubmission(dto: AdminAuditDto): Promise<AiAdminAuditResponse> {
    const mode: AdminAuditMode = dto.mode === 'partnership' ? 'partnership' : 'place';

    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(dto.placeId),
      include: {
        detail: true,
        businessClaims: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            businessName: true,
            contactPerson: true,
            whatsappNumber: true,
            socialMediaLink: true,
            adminNotes: true,
            status: true,
          },
        },
      },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    const otherPlaces = await this.prisma.place.findMany({
      where: {
        id: { not: place.id },
        status: { not: PlaceStatus.REJECTED },
        city: { equals: place.city, mode: 'insensitive' },
      },
      select: {
        id: true,
        name: true,
        city: true,
        address: true,
        latitude: true,
        longitude: true,
        status: true,
      },
      take: 100,
    });

    const resolvedCategories = resolvePlaceCategories(
      place.categories,
      place.category,
    ).map((c) => String(c).toLowerCase());
    const detail = place.detail;
    const latestClaim = place.businessClaims[0] ?? null;

    const auditInput = {
      id: place.id,
      name: place.name,
      categories: resolvedCategories,
      address: place.address,
      city: place.city,
      latitude: place.latitude,
      longitude: place.longitude,
      priceRange: place.priceRange || '',
      openStatus: place.openStatus || '',
      description: detail?.description || '',
      openingHours: detail?.openingHours ?? null,
      facilities: Array.isArray(detail?.facilities) ? detail.facilities : [],
      recommendedMenu: detail?.recommendedMenu || '',
      menusCount: Array.isArray(detail?.menus) ? detail.menus.length : 0,
      menuImagesCount: Array.isArray(detail?.menuImages) ? detail.menuImages.length : 0,
      hasCoverImage: Boolean(place.coverImageUrl && place.coverImageUrl.trim()),
      venuePhotosCount: Array.isArray(detail?.venuePhotos) ? detail.venuePhotos.length : 0,
      contactPhone: detail?.contactPhone ?? null,
      instagram: detail?.instagram ?? null,
      bookingUrl: detail?.bookingUrl ?? null,
      status: String(place.status).toLowerCase(),
      partnershipStatus: String(place.partnershipStatus).toLowerCase(),
      latestClaim: latestClaim
        ? {
            businessName: latestClaim.businessName,
            contactPerson: latestClaim.contactPerson,
            whatsappNumber: latestClaim.whatsappNumber,
            socialMediaLink: latestClaim.socialMediaLink ?? null,
            adminNotes: latestClaim.adminNotes ?? null,
            status: String(latestClaim.status).toLowerCase(),
          }
        : null,
    };

    const duplicates = findPotentialDuplicatePlaces(auditInput, otherPlaces);
    const modelName = this.geminiAdapter.getModelName();

    let source: 'gemini' | 'fallback' = 'fallback';
    let payload = buildFallbackAdminAudit(auditInput, mode, duplicates);
    let fallbackReason: string | undefined;

    if (this.geminiAdapter.isConfigured()) {
      try {
        const rawPayload =
          await this.geminiAdapter.generateStructuredJson<Record<string, unknown>>({
            systemInstruction: buildAdminAuditSystemInstruction(mode),
            prompt: JSON.stringify({
              auditMode: mode,
              submission: auditInput,
              potentialDuplicates: duplicates,
            }),
            responseSchema: ADMIN_AUDIT_RESPONSE_SCHEMA,
            timeoutMs: Number(this.configService.get('AI_TIMEOUT_MS')) || 12_000,
            temperature: 0.2,
          });

        const normalized = normalizeAdminAuditPayload(rawPayload, duplicates);
        if (normalized) {
          source = 'gemini';
          payload = normalized;
        } else {
          fallbackReason = 'Menampilkan hasil pemeriksaan cepat karena respons AI belum lengkap.';
        }
      } catch (error) {
        const rawErr =
          error instanceof Error ? error.message : 'Layanan asisten AI sedang sibuk.';
        this.logger.warn(`Mengaktifkan fallback AI Admin Audit (${place.id}): ${rawErr}`);
        fallbackReason = 'Menampilkan hasil pemeriksaan cepat karena asisten AI sedang sibuk.';
      }
    } else {
      fallbackReason = 'Menampilkan hasil pemeriksaan cepat karena asisten AI sedang tidak aktif.';
    }

    return {
      placeId: place.id,
      mode,
      ...payload,
      meta: {
        source,
        model: modelName,
        analyzedAt: new Date().toISOString(),
        ...(fallbackReason ? { fallbackReason } : {}),
      },
    };
  }
}

import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessClaimStatus,
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
  Prisma,
  PromotionStatus,
  ReservationStatus,
  UserRole,
} from '@prisma/client';
import { randomBytes } from 'node:crypto';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import {
  GamificationService,
  XP_REWARDS,
} from '../gamification/gamification.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateAdminPromotionDto,
  UpdateAdminPromotionDto,
} from './dto/admin-promotion.dto.js';
import { CreatePlaceDto } from './dto/create-place.dto.js';
import { CreatePromotionDto } from './dto/create-promotion.dto.js';
import { UpsertReviewDto } from './dto/create-review.dto.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { ModeratePartnershipDto } from './dto/moderate-partnership.dto.js';
import { ModeratePlaceDto } from './dto/moderate-place.dto.js';
import { PlaceDetailQueryDto } from './dto/place-detail-query.dto.js';
import { QueryPlacesDto } from './dto/query-places.dto.js';
import { QueryReservationsDto } from './dto/query-reservations.dto.js';
import { ReplyReviewDto } from './dto/reply-review.dto.js';
import { UpdatePlaceDto } from './dto/update-place.dto.js';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto.js';
import {
  CATALOG_CACHE_TTL_MS,
  DEFAULT_ORIGIN_LAT,
  DEFAULT_ORIGIN_LNG,
  UUID_REGEX,
  assertOwnerOrAdmin,
  calculateHaversineKm,
  isPlace24Hours,
  isPlaceNew,
  isPlaceOpenNow,
  isPlaceTrending,
  mapCategoryToPrismaEnum,
  matchesFacilities,
  matchesSearchQuery,
  normalizeCategoryFilter,
  resolvePlaceCategories,
  resolvePlaceWhere,
} from './places.utils.js';

export interface PlaceItem {
  id: string;
  name: string;
  category: string;
  categories?: string[];
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  cover_image_url: string;
  imageUrl?: string;
  rating: number;
  review_count: number;
  price_range: string;
  open_status: string;
  distanceKm?: number;
  facilities?: string[];
  recommended_menu?: string;
  status: 'approved' | 'pending' | 'rejected';
  added_by?: string;
  booking_url?: string;
  is_partner?: boolean;
  partnership_status?: string;
  description?: string;
  opening_hours?: any;
  menus?: any[];
  menu_images?: string[];
  venue_photos?: any[];
  contact_phone?: string;
  instagram?: string;
  owner_id?: string;
}

export function normalizePlaceCategory(
  rawCat?: string,
): 'nongkrong' | 'nugas' | 'olahraga' | 'fasilitas_publik' {
  if (!rawCat) return 'nongkrong';
  const c = String(rawCat).toLowerCase().trim();
  if (c.includes('fasilitas') || c.includes('publik') || c.includes('taman')) {
    return 'fasilitas_publik';
  }
  if (c.includes('nugas') || c.includes('kerja') || c.includes('coworking') || c.includes('co-working')) {
    return 'nugas';
  }
  if (c.includes('olahraga') || c.includes('sport') || c.includes('fitness') || c.includes('biliar') || c.includes('gym')) {
    return 'olahraga';
  }
  return 'nongkrong';
}

export interface PublicPlaceItem {
  id: string;
  slug: string | null;
  name: string;
  category: string;
  categories: string[];
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string;
  cover_image_url: string;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  review_count: number;
  priceRange: string;
  price_range: string;
  openStatus: string;
  open_status: string;
  isOpenNow: boolean;
  is24Hours: boolean;
  distanceKm: number;
  facilities: string[];
  recommendedMenu: string;
  recommended_menu: string;
  bookingUrl: string | null;
  booking_url: string | null;
  isPartner: boolean;
  is_partner: boolean;
  partnershipStatus: string;
  partnership_status: string;
  status: string;
  description: string;
  openingHours: unknown;
  opening_hours: unknown;
  menus: unknown[];
  menuImages: string[];
  menu_images: string[];
  venuePhotos: string[];
  venue_photos: string[];
  contactPhone: string | null;
  contact_phone: string | null;
  instagram: string | null;
  addedById: string | null;
  added_by: string | null;
  ownerId: string | null;
  owner_id: string | null;
  createdAt: string;
  created_at: string;
}

export interface PaginatedPlacesResponse {
  data: PublicPlaceItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    origin: {
      latitude: number;
      longitude: number;
      isDefault: boolean;
    };
  };
}

export interface PlaceReviewItem {
  id: string;
  placeId: string;
  userId: string;
  author: string;
  initials: string;
  avatarUrl: string | null;
  campus: string;
  role: string;
  score: number;
  rating: number;
  stars: number;
  reviewText: string;
  text: string;
  photoUrls: string[];
  visitWith: string | null;
  facilityScore: number | null;
  atmosphereScore: number | null;
  valueScore: number | null;
  serviceScore: number | null;
  ownerReply: string | null;
  ownerRepliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertPlaceReviewResponse {
  review: PlaceReviewItem;
  isUpdated: boolean;
  placeRating: {
    rating: number;
    reviewCount: number;
  };
  gamification: {
    xpAwarded: number;
    pointsAwarded: number;
    xpPoints: number;
    pointsBalance: number;
    badgeId: string | null;
    badge: {
      id: string;
      name: string;
      tierName: string;
      minXp: number;
      maxXp: number;
      icon: string;
      badgeColor: string;
    } | null;
  };
}

export interface DeletePlaceReviewResponse {
  deleted: boolean;
  placeId: string;
  placeRating: {
    rating: number;
    reviewCount: number;
  };
}

export interface CreatePlaceResponse extends PublicPlaceItem {
  gamification: {
    xpAwarded: number;
    pointsAwarded: number;
    xpPoints: number;
    pointsBalance: number;
    badgeId: string | null;
    badge: {
      id: string;
      name: string;
      tierName: string;
      minXp: number;
      maxXp: number;
      icon: string;
      badgeColor: string;
    } | null;
  };
  notification: {
    id: string;
    title: string;
    message: string;
    type: string;
    targetUrl: string | null;
    createdAt: string;
  };
}

export interface DeletePlaceResponse {
  deleted: boolean;
  success: boolean;
  placeId: string;
  roleReverted: boolean;
}

export interface ReservationItem {
  id: string;
  bookingCode: string;
  placeId: string;
  userId: string | null;
  guestName: string;
  campus: string;
  phone: string;
  reservationDate: string;
  date: string;
  reservationTime: string;
  time: string;
  guestsCount: number;
  needs: string;
  status: ReservationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPlaceReviewItem extends PlaceReviewItem {
  placeName: string;
  placeSlug: string | null;
  userEmail: string;
}

export interface PromotionItem {
  id: string;
  placeId: string | null;
  ownerId: string;
  placeName: string;
  placeSlug?: string | null;
  placeCity?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  title: string;
  subtitle: string | null;
  bannerUrl: string;
  targetUrl: string | null;
  startDate: string;
  endDate: string;
  isFallback: boolean;
  status: PromotionStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

const SEATING_AREA_LABELS: Record<string, string> = {
  indoor: 'Area Indoor',
  outdoor: 'Area Outdoor',
  pod: 'Private Pod',
};

@Injectable()
export class PlacesService {
  private readonly logger = new Logger(PlacesService.name);
  private catalogCacheVersion = 0;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Inject(GamificationService)
    private readonly gamificationService: GamificationService,
  ) {}

  private mapPrismaPlaceToPublicItem(
    place: any,
    originLat: number = DEFAULT_ORIGIN_LAT,
    originLng: number = DEFAULT_ORIGIN_LNG,
  ): PublicPlaceItem {
    const detail = place.detail;
    const facilities = Array.isArray(detail?.facilities)
      ? detail.facilities
      : [];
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
    const menuImages = Array.isArray(detail?.menuImages)
      ? detail.menuImages
      : [];
    const venuePhotos = Array.isArray(detail?.venuePhotos)
      ? detail.venuePhotos
      : [];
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
    );
    const categoriesLower = resolvedCategories.map((c) => String(c).toLowerCase());
    const categoryLower = categoriesLower[0] || String(place.category).toLowerCase();
    const statusLower = String(place.status).toLowerCase();
    const partnershipLower = String(place.partnershipStatus).toLowerCase();

    return {
      id: place.id,
      slug: place.slug ?? null,
      name: place.name,
      category: categoryLower,
      categories: categoriesLower,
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
      partnershipStatus: partnershipLower,
      partnership_status: partnershipLower,
      status: statusLower,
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
      ownerId: place.ownerId ?? place.addedById ?? null,
      owner_id: place.ownerId ?? place.addedById ?? null,
      createdAt: createdAtIso,
      created_at: createdAtIso,
    };
  }

  private mapPrismaReviewToItem(row: any): PlaceReviewItem {
    const author = row.user?.fullName || 'Pengguna';
    const campus = row.user?.campus || 'Pengguna pNongki!';
    const initials = author
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part: string) => part[0]?.toUpperCase() || '')
      .join('') || 'U';
    const score = Number(row.score) || 5;
    const createdAtIso =
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : new Date(row.createdAt).toISOString();
    const updatedAtIso =
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : new Date(row.updatedAt || row.createdAt).toISOString();

    return {
      id: row.id,
      placeId: row.placeId,
      userId: row.userId,
      author,
      initials,
      avatarUrl: row.user?.avatarUrl ?? null,
      campus,
      role: campus,
      score,
      rating: score,
      stars: score,
      reviewText: row.reviewText || '',
      text: row.reviewText || '',
      photoUrls: Array.isArray(row.photoUrls) ? row.photoUrls : [],
      visitWith: row.visitWith ?? null,
      facilityScore: row.facilityScore ?? null,
      atmosphereScore: row.atmosphereScore ?? null,
      valueScore: row.valueScore ?? null,
      serviceScore: row.serviceScore ?? null,
      ownerReply: row.ownerReply ?? null,
      ownerRepliedAt:
        row.ownerRepliedAt instanceof Date
          ? row.ownerRepliedAt.toISOString()
          : row.ownerRepliedAt
          ? new Date(row.ownerRepliedAt).toISOString()
          : null,
      createdAt: createdAtIso,
      updatedAt: updatedAtIso,
    };
  }

  invalidateCatalogCache(): void {
    this.catalogCacheVersion += 1;
  }

  private assertOwnerOrAdmin(
    place: { ownerId: string | null },
    actor: AuthenticatedUser,
    message: string,
  ): void {
    assertOwnerOrAdmin(place, actor, message);
  }

  private mapPrismaPromotionToItem(row: any, placeNameFallback = ''): PromotionItem {
    const toIso = (val: Date | string) =>
      val instanceof Date ? val.toISOString() : new Date(val).toISOString();

    return {
      id: row.id,
      placeId: row.placeId ?? null,
      ownerId: row.ownerId,
      placeName: row.place?.name || placeNameFallback || '',
      placeSlug: row.place?.slug ?? null,
      placeCity: row.place?.city ?? null,
      ownerName: row.owner?.fullName ?? null,
      ownerEmail: row.owner?.email ?? null,
      title: row.title || '',
      subtitle: row.subtitle ?? null,
      bannerUrl: row.bannerUrl || '',
      targetUrl: row.targetUrl ?? null,
      startDate: toIso(row.startDate),
      endDate: toIso(row.endDate),
      isFallback: Boolean(row.isFallback),
      status: row.status || PromotionStatus.PENDING,
      adminNotes: row.adminNotes ?? null,
      createdAt: toIso(row.createdAt),
      updatedAt: toIso(row.updatedAt || row.createdAt),
    };
  }

  private mapPrismaReservationToItem(row: any): ReservationItem {
    const bookingCode = `PNK-${String(row.id)
      .replace(/-/g, '')
      .slice(0, 6)
      .toUpperCase()}`;
    const createdAtIso =
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : new Date(row.createdAt).toISOString();
    const updatedAtIso =
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : new Date(row.updatedAt || row.createdAt).toISOString();

    return {
      id: row.id,
      bookingCode,
      placeId: row.placeId,
      userId: row.userId ?? null,
      guestName: row.guestName || row.user?.fullName || 'Tamu',
      campus: row.campus || row.user?.campus || 'Pengguna',
      phone: row.phone || row.user?.phoneNumber || '',
      reservationDate: row.reservationDate,
      date: row.reservationDate,
      reservationTime: row.reservationTime,
      time: row.reservationTime,
      guestsCount: Number(row.guestsCount) || 1,
      needs: row.needs || '',
      status: row.status as ReservationStatus,
      createdAt: createdAtIso,
      updatedAt: updatedAtIso,
    };
  }

  async findAll(dto: QueryPlacesDto = {}): Promise<PaginatedPlacesResponse> {
    if ((dto.lat !== undefined) !== (dto.lng !== undefined)) {
      throw new BadRequestException('Parameter lat dan lng harus dikirim bersamaan.');
    }

    const page = dto.page ?? 1;
    const limit = dto.limit ?? 12;
    const originLat = dto.lat ?? DEFAULT_ORIGIN_LAT;
    const originLng = dto.lng ?? DEFAULT_ORIGIN_LNG;
    const isDefaultOrigin = dto.lat === undefined;
    const normalizedCategory = normalizeCategoryFilter(dto.category);
    const normalizedQuery = (dto.query || '').trim();
    const normalizedCity = (dto.city || '').trim();
    const normalizedFacilities = Array.isArray(dto.facilities)
      ? [...dto.facilities].map((f) => f.trim()).filter(Boolean)
      : [];
    const sort =
      dto.sort && dto.sort !== 'default' ? dto.sort : 'distance';

    const cacheKey = `places:catalog:v${this.catalogCacheVersion}:${JSON.stringify({
      page,
      limit,
      query: normalizedQuery.toLowerCase(),
      category: normalizedCategory,
      facilities: normalizedFacilities.map((f) => f.toLowerCase()).sort(),
      minRating: dto.minRating ?? null,
      openNow: dto.openNow ?? null,
      open24Hours: dto.open24Hours ?? null,
      lat: Number(originLat.toFixed(4)),
      lng: Number(originLng.toFixed(4)),
      radiusKm: dto.radiusKm ?? null,
      city: normalizedCity.toLowerCase(),
      sort,
    })}`;

    const cached = await this.cacheManager.get<PaginatedPlacesResponse>(cacheKey);
    if (cached) {
      return cached;
    }

    const where: Prisma.PlaceWhereInput = {
      status: PlaceStatus.APPROVED,
    };

    const prismaCategory = mapCategoryToPrismaEnum(normalizedCategory);
    if (prismaCategory) {
      where.OR = [
        { categories: { has: prismaCategory } },
        { category: prismaCategory },
      ];
    } else if (normalizedCategory === 'partnership') {
      where.isPartner = true;
      where.partnershipStatus = PartnershipStatus.APPROVED;
    }

    if (dto.minRating !== undefined) {
      where.rating = { gte: dto.minRating };
    }

    if (normalizedCity) {
      where.city = { contains: normalizedCity, mode: 'insensitive' };
    }

    const rows = await this.prisma.place.findMany({
      where,
      include: { detail: true },
    });

    const mapped = rows
      .filter((place) => place.status === PlaceStatus.APPROVED)
      .map((place) => ({
        createdAtDate:
          place.createdAt instanceof Date
            ? place.createdAt
            : new Date(place.createdAt),
        item: this.mapPrismaPlaceToPublicItem(place, originLat, originLng),
      }))
      .filter(({ item, createdAtDate }) => {
        if (
          normalizedQuery &&
          !matchesSearchQuery(
            {
              name: item.name,
              address: item.address,
              city: item.city,
              description: item.description,
              recommendedMenu: item.recommendedMenu,
              facilities: item.facilities,
            },
            normalizedQuery,
          )
        ) {
          return false;
        }

        if (
          (normalizedCategory === 'baru-ditambahkan' ||
            normalizedCategory === 'baru') &&
          !isPlaceNew(createdAtDate)
        ) {
          return false;
        }

        if (
          normalizedCategory === 'trending' &&
          !isPlaceTrending(item.rating, item.reviewCount)
        ) {
          return false;
        }

        if (
          normalizedFacilities.length > 0 &&
          !matchesFacilities(item.facilities, normalizedFacilities)
        ) {
          return false;
        }

        if (dto.openNow === true && !item.isOpenNow) {
          return false;
        }
        if (dto.openNow === false && item.isOpenNow) {
          return false;
        }

        if (dto.open24Hours === true && !item.is24Hours) {
          return false;
        }
        if (dto.open24Hours === false && item.is24Hours) {
          return false;
        }

        if (dto.radiusKm !== undefined && item.distanceKm > dto.radiusKm) {
          return false;
        }

        return true;
      });

    mapped.sort((a, b) => {
      if (sort === 'rating') {
        return (
          b.item.rating - a.item.rating ||
          b.item.reviewCount - a.item.reviewCount ||
          a.item.distanceKm - b.item.distanceKm
        );
      }
      if (sort === 'newest') {
        return (
          b.createdAtDate.getTime() - a.createdAtDate.getTime() ||
          a.item.distanceKm - b.item.distanceKm
        );
      }
      if (sort === 'popular') {
        const scoreB = b.item.rating * 100 + b.item.reviewCount;
        const scoreA = a.item.rating * 100 + a.item.reviewCount;
        return scoreB - scoreA || a.item.distanceKm - b.item.distanceKm;
      }
      return (
        a.item.distanceKm - b.item.distanceKm ||
        b.item.rating - a.item.rating ||
        a.item.name.localeCompare(b.item.name)
      );
    });

    const total = mapped.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const pagedData = mapped
      .slice(startIndex, startIndex + limit)
      .map((entry) => entry.item);

    const response: PaginatedPlacesResponse = {
      data: pagedData,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1 && totalPages > 0,
        origin: {
          latitude: originLat,
          longitude: originLng,
          isDefault: isDefaultOrigin,
        },
      },
    };

    await this.cacheManager.set(cacheKey, response, CATALOG_CACHE_TTL_MS);
    return response;
  }

  async findOne(
    idOrSlug: string,
    query: PlaceDetailQueryDto = {},
  ): Promise<PublicPlaceItem> {
    if ((query.lat !== undefined) !== (query.lng !== undefined)) {
      throw new BadRequestException(
        'Parameter lat dan lng harus dikirim bersamaan.',
      );
    }

    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      include: { detail: true },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    return this.mapPrismaPlaceToPublicItem(
      place,
      query.lat ?? DEFAULT_ORIGIN_LAT,
      query.lng ?? DEFAULT_ORIGIN_LNG,
    );
  }

  async create(
    userId: string,
    dto: CreatePlaceDto,
  ): Promise<CreatePlaceResponse> {
    const cleanSlugBase =
      dto.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') || 'spot';
    const generatedSlug = `${cleanSlugBase}-${randomBytes(3).toString('hex')}`;
    const requestPartnership = Boolean(dto.requestPartnership);
    const partnershipStatus = requestPartnership
      ? PartnershipStatus.PENDING
      : PartnershipStatus.NONE;
    const requestedCategories =
      dto.categories && dto.categories.length > 0
        ? Array.from(new Set(dto.categories))
        : dto.category
          ? [dto.category]
          : [];
    if (requestedCategories.length === 0) {
      throw new BadRequestException('Pilih minimal 1 kategori utama.');
    }
    const categoriesEnum = requestedCategories.map((c) => PlaceCategory[c]);
    const categoryEnum = categoriesEnum[0];
    const venuePhotos = dto.venuePhotos ?? [];
    const menuImages = dto.menuImages ?? [];
    const coverImageUrl = dto.coverImageUrl || venuePhotos[0] || null;
    const openingHours =
      dto.openingHours ?? {
        senin_jumat: '08:00 - 23:00',
        sabtu_minggu: '08:00 - 00:00',
      };

    const result = await this.prisma.$transaction(async (tx) => {
      const createdPlace = await tx.place.create({
        data: {
          name: dto.name,
          slug: generatedSlug,
          category: categoryEnum,
          categories: categoriesEnum,
          address: dto.address,
          city: dto.city,
          latitude: dto.latitude,
          longitude: dto.longitude,
          coverImageUrl,
          priceRange: dto.priceRange || null,
          openStatus: dto.openStatus || null,
          status: PlaceStatus.PENDING,
          isPartner: false,
          partnershipStatus,
          addedById: userId,
        },
      });

      const createdDetail = await tx.placeDetail.create({
        data: {
          placeId: createdPlace.id,
          description: dto.description || '',
          openingHours: openingHours as Prisma.InputJsonValue,
          facilities: dto.facilities ?? [],
          recommendedMenu: dto.recommendedMenu || '',
          menus: (dto.menus ?? []) as unknown as Prisma.InputJsonValue,
          menuImages,
          venuePhotos,
          bookingUrl: dto.bookingUrl || null,
          contactPhone: dto.contactPhone || null,
          instagram: dto.instagram || null,
        },
      });

      if (requestPartnership) {
        const ticketCode = `PTR-${randomBytes(3).toString('hex').toUpperCase()}`;
        await tx.businessClaim.create({
          data: {
            userId,
            placeId: createdPlace.id,
            businessName: createdPlace.name,
            contactPerson: `${dto.picName || 'Owner'} (${dto.picRole || 'Pemilik Usaha'})`,
            whatsappNumber: dto.contactPhone || '-',
            socialMediaLink: dto.instagram || dto.picEmail || null,
            status: BusinessClaimStatus.PENDING,
            adminNotes: `[${ticketCode}] Pengajuan Kemitraan: ${dto.partnershipServices || 'Official Partner'}. Dokumen: ${dto.legalDoc || '-'}. Bukti: ${dto.proofUrl || '-'}. Catatan: ${dto.partnershipNotes || '-'}`,
          },
        });
      }

      const gamificationTotals = await this.gamificationService.awardContribution(
        tx,
        userId,
        XP_REWARDS.ADD_PLACE,
        XP_REWARDS.ADD_PLACE,
      );

      const badge = gamificationTotals.badgeId
        ? await tx.badge.findUnique({
            where: { id: gamificationTotals.badgeId },
            select: {
              id: true,
              name: true,
              tierName: true,
              minXp: true,
              maxXp: true,
              icon: true,
              badgeColor: true,
            },
          })
        : null;

      const createdNotification = await tx.notification.create({
        data: {
          userId,
          title: requestPartnership
            ? 'Pengajuan Tempat & Kemitraan Diterima (+50 XP)'
            : 'Pengajuan Tempat Baru Diterima (+50 XP)',
          message: `Tempat "${createdPlace.name}" telah tercatat dan menunggu verifikasi admin. Kamu memperoleh +${XP_REWARDS.ADD_PLACE} XP dan +${XP_REWARDS.ADD_PLACE} Poin Hadiah.`,
          type: 'place_submission',
          isRead: false,
          targetUrl: '#profile',
        },
      });

      return {
        place: { ...createdPlace, detail: createdDetail },
        gamification: {
          xpAwarded: XP_REWARDS.ADD_PLACE,
          pointsAwarded: XP_REWARDS.ADD_PLACE,
          xpPoints: gamificationTotals.xpPoints,
          pointsBalance: gamificationTotals.pointsBalance,
          badgeId: gamificationTotals.badgeId,
          badge,
        },
        notification: {
          id: createdNotification.id,
          title: createdNotification.title,
          message: createdNotification.message,
          type: createdNotification.type,
          targetUrl: createdNotification.targetUrl,
          createdAt:
            createdNotification.createdAt instanceof Date
              ? createdNotification.createdAt.toISOString()
              : new Date(createdNotification.createdAt).toISOString(),
        },
      };
    });

    this.invalidateCatalogCache();
    return {
      ...this.mapPrismaPlaceToPublicItem(result.place),
      gamification: result.gamification,
      notification: result.notification,
    };
  }

  async findMyPlaces(userId?: string): Promise<PublicPlaceItem[]> {
    const cleanUserId = String(userId || '').trim();
    if (!UUID_REGEX.test(cleanUserId)) {
      return [];
    }

    const places = await this.prisma.place.findMany({
      where: {
        OR: [{ ownerId: cleanUserId }, { addedById: cleanUserId }],
      },
      include: { detail: true },
      orderBy: { createdAt: 'desc' },
    });

    return places.map((place) => this.mapPrismaPlaceToPublicItem(place));
  }

  async update(
    idOrSlug: string,
    actor: AuthenticatedUser,
    dto: UpdatePlaceDto,
  ): Promise<PublicPlaceItem> {
    if ((dto.latitude !== undefined) !== (dto.longitude !== undefined)) {
      throw new BadRequestException(
        'Parameter latitude dan longitude harus dikirim bersamaan.',
      );
    }

    const updatedPlace = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.place.findUnique({
        where: resolvePlaceWhere(idOrSlug),
        include: { detail: true },
      });

      if (!existing) {
        throw new NotFoundException('Tempat tidak ditemukan.');
      }

      const isAdminActor =
        actor.role === UserRole.ADMIN || actor.role === UserRole.SUPER_ADMIN;
      const isVerifiedOwner =
        Boolean(existing.ownerId) && existing.ownerId === actor.sub;
      const isOriginalSubmitter =
        Boolean(existing.addedById) && existing.addedById === actor.sub;

      if (!isAdminActor && !isVerifiedOwner && !isOriginalSubmitter) {
        throw new ForbiddenException(
          'Anda tidak memiliki izin untuk mengubah profil tempat ini.',
        );
      }

      const placeData: Prisma.PlaceUpdateInput = {};
      if (!isAdminActor && !isVerifiedOwner) {
        // Edit oleh pengaju non-mitra mengembalikan tempat ke antrean review admin.
        placeData.status = PlaceStatus.PENDING;
      }

      const canSubmitPartnership =
        Boolean(dto.requestPartnership) &&
        existing.partnershipStatus !== PartnershipStatus.APPROVED &&
        existing.partnershipStatus !== PartnershipStatus.PENDING;

      if (canSubmitPartnership) {
        placeData.partnershipStatus = PartnershipStatus.PENDING;
      }
      if (dto.name !== undefined) placeData.name = dto.name;
      if (dto.categories !== undefined) {
        const nextCategories = Array.from(new Set(dto.categories)).map(
          (c) => PlaceCategory[c],
        );
        if (nextCategories.length === 0) {
          throw new BadRequestException('Pilih minimal 1 kategori utama.');
        }
        placeData.categories = nextCategories;
        placeData.category = nextCategories[0];
      } else if (dto.category !== undefined) {
        const primaryCat = PlaceCategory[dto.category];
        const existingCats = resolvePlaceCategories(
          existing.categories,
          existing.category,
        );
        placeData.category = primaryCat;
        placeData.categories = [
          primaryCat,
          ...existingCats.filter((c) => c !== primaryCat),
        ];
      }
      if (dto.address !== undefined) placeData.address = dto.address;
      if (dto.city !== undefined) placeData.city = dto.city;
      if (dto.latitude !== undefined && dto.longitude !== undefined) {
        placeData.latitude = dto.latitude;
        placeData.longitude = dto.longitude;
      }
      if (dto.priceRange !== undefined) placeData.priceRange = dto.priceRange;
      if (dto.openStatus !== undefined) placeData.openStatus = dto.openStatus;

      if (dto.coverImageUrl !== undefined) {
        placeData.coverImageUrl =
          dto.coverImageUrl || dto.venuePhotos?.[0] || null;
      } else if (!existing.coverImageUrl && dto.venuePhotos?.length) {
        placeData.coverImageUrl = dto.venuePhotos[0];
      }

      const normalizedMenus =
        dto.menus !== undefined
          ? dto.menus.map((item, idx) => {
              const isRecommended = Boolean(item.isRecommended);
              const rawTag = item.tag?.trim();
              const cleanTag =
                rawTag || (isRecommended ? 'Rekomendasi' : undefined);
              const keepTag =
                Boolean(cleanTag) &&
                (isRecommended || cleanTag !== 'Rekomendasi');

              return {
                id: item.id?.trim() || `menu-${Date.now()}-${idx + 1}`,
                name: item.name.trim(),
                price: item.price.trim(),
                category: item.category?.trim() || 'kopi',
                image: item.image?.trim() || '',
                desc: item.desc?.trim() || '',
                isRecommended,
                ...(keepTag
                  ? { tag: cleanTag, tagType: item.tagType || 'primary' }
                  : {}),
              };
            })
          : undefined;

      let derivedRecommendedMenu: string | null | undefined;
      if (dto.recommendedMenu !== undefined) {
        derivedRecommendedMenu = dto.recommendedMenu ?? '';
      } else if (normalizedMenus !== undefined) {
        derivedRecommendedMenu = normalizedMenus
          .filter((m) => m.isRecommended)
          .map((m) => m.name)
          .join(', ')
          .slice(0, 160);
      }

      const detailUpdateData: Prisma.PlaceDetailUpdateInput = {};
      const detailCreateData: Prisma.PlaceDetailUncheckedCreateInput = {
        placeId: existing.id,
      };

      if (dto.description !== undefined) {
        detailUpdateData.description = dto.description;
        detailCreateData.description = dto.description;
      }
      if (dto.openingHours !== undefined) {
        detailUpdateData.openingHours = dto.openingHours as Prisma.InputJsonValue;
        detailCreateData.openingHours = dto.openingHours as Prisma.InputJsonValue;
      }
      if (dto.facilities !== undefined) {
        detailUpdateData.facilities = dto.facilities;
        detailCreateData.facilities = dto.facilities;
      }
      if (derivedRecommendedMenu !== undefined) {
        detailUpdateData.recommendedMenu = derivedRecommendedMenu;
        detailCreateData.recommendedMenu = derivedRecommendedMenu;
      }
      if (normalizedMenus !== undefined) {
        detailUpdateData.menus = normalizedMenus as unknown as Prisma.InputJsonValue;
        detailCreateData.menus = normalizedMenus as unknown as Prisma.InputJsonValue;
      }
      if (dto.menuImages !== undefined) {
        detailUpdateData.menuImages = dto.menuImages;
        detailCreateData.menuImages = dto.menuImages;
      }
      if (dto.venuePhotos !== undefined) {
        detailUpdateData.venuePhotos = dto.venuePhotos;
        detailCreateData.venuePhotos = dto.venuePhotos;
      }
      if (dto.bookingUrl !== undefined) {
        detailUpdateData.bookingUrl = dto.bookingUrl;
        detailCreateData.bookingUrl = dto.bookingUrl;
      }
      if (dto.contactPhone !== undefined) {
        detailUpdateData.contactPhone = dto.contactPhone;
        detailCreateData.contactPhone = dto.contactPhone;
      }
      if (dto.instagram !== undefined) {
        detailUpdateData.instagram = dto.instagram;
        detailCreateData.instagram = dto.instagram;
      }

      const savedPlace =
        Object.keys(placeData).length > 0
          ? await tx.place.update({
              where: { id: existing.id },
              data: placeData,
            })
          : existing;

      const savedDetail =
        Object.keys(detailUpdateData).length > 0
          ? await tx.placeDetail.upsert({
              where: { placeId: existing.id },
              update: detailUpdateData,
              create: detailCreateData,
            })
          : existing.detail;

      if (canSubmitPartnership) {
        const ticketCode = `PTR-${randomBytes(3).toString('hex').toUpperCase()}`;
        await tx.businessClaim.create({
          data: {
            userId: actor.sub,
            placeId: existing.id,
            businessName: savedPlace.name,
            contactPerson: `${dto.picName || 'Owner'} (${dto.picRole || 'Pemilik Usaha'})`,
            whatsappNumber: dto.contactPhone || savedDetail?.contactPhone || '-',
            socialMediaLink: dto.instagram || savedDetail?.instagram || dto.picEmail || null,
            status: BusinessClaimStatus.PENDING,
            adminNotes: `[${ticketCode}] Pengajuan Kemitraan: ${dto.partnershipServices || 'Official Partner'}. Dokumen: ${dto.legalDoc || '-'}. Bukti: ${dto.proofUrl || '-'}. Catatan: ${dto.partnershipNotes || '-'}`,
          },
        });
      }

      if (!isAdminActor && !isVerifiedOwner) {
        await tx.notification.create({
          data: {
            userId: actor.sub,
            title: 'Perubahan Tempat Menunggu Review',
            message: `Pembaruan data "${savedPlace.name}" telah dikirim dan menunggu peninjauan ulang admin pNongki!.`,
            type: 'place_submission',
            isRead: false,
            targetUrl: '#profile',
          },
        });
      }

      return { ...savedPlace, detail: savedDetail };
    });

    this.invalidateCatalogCache();
    return this.mapPrismaPlaceToPublicItem(updatedPlace);
  }

  private async syncOwnerRolesInTx(
    tx: Prisma.TransactionClient,
    userIds: Iterable<string>,
    actorId?: string,
  ): Promise<boolean> {
    let actorRoleReverted = false;
    const uniqueIds = Array.from(new Set(userIds)).filter(Boolean);

    for (const uid of uniqueIds) {
      const userRecord = await tx.user.findUnique({
        where: { id: uid },
        select: { role: true },
      });
      if (!userRecord || userRecord.role !== UserRole.OWNER) {
        continue;
      }

      const remainingPartnerPlaceCount = await tx.place.count({
        where: {
          OR: [{ addedById: uid }, { ownerId: uid }],
          AND: {
            OR: [
              { isPartner: true },
              {
                partnershipStatus: {
                  in: [PartnershipStatus.APPROVED, PartnershipStatus.PENDING],
                },
              },
            ],
          },
        },
      });
      const remainingActiveClaimCount = await tx.businessClaim.count({
        where: {
          userId: uid,
          status: {
            in: [BusinessClaimStatus.APPROVED, BusinessClaimStatus.PENDING],
          },
        },
      });

      if (remainingPartnerPlaceCount === 0 && remainingActiveClaimCount === 0) {
        await tx.user.update({
          where: { id: uid },
          data: { role: UserRole.USER },
        });
        if (actorId && uid === actorId) {
          actorRoleReverted = true;
        }
      }
    }

    return actorRoleReverted;
  }

  async applyPartnership(
    idOrSlug: string,
    userId: string,
    partnershipData: Record<string, any> = {},
  ): Promise<PublicPlaceItem> {
    const placeId = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.place.findUnique({
        where: resolvePlaceWhere(idOrSlug),
        select: { id: true, name: true },
      });

      if (!existing) {
        throw new NotFoundException('Tempat tidak ditemukan.');
      }

      await tx.place.update({
        where: { id: existing.id },
        data: { partnershipStatus: PartnershipStatus.PENDING },
      });

      if (partnershipData.contactPhone || partnershipData.instagram) {
        await tx.placeDetail.upsert({
          where: { placeId: existing.id },
          update: {
            ...(partnershipData.contactPhone
              ? { contactPhone: String(partnershipData.contactPhone).trim() }
              : {}),
            ...(partnershipData.instagram
              ? { instagram: String(partnershipData.instagram).trim() }
              : {}),
          },
          create: {
            placeId: existing.id,
            contactPhone: partnershipData.contactPhone
              ? String(partnershipData.contactPhone).trim()
              : null,
            instagram: partnershipData.instagram
              ? String(partnershipData.instagram).trim()
              : null,
          },
        });
      }

      const ticketCode =
        partnershipData.ticketCode ||
        `PTR-${randomBytes(3).toString('hex').toUpperCase()}`;

      await tx.businessClaim.create({
        data: {
          userId,
          placeId: existing.id,
          businessName: existing.name,
          contactPerson: `${partnershipData.picName || 'PIC'} (${partnershipData.picRole || 'Owner'})`,
          whatsappNumber: String(partnershipData.contactPhone || '-'),
          socialMediaLink:
            partnershipData.instagram || partnershipData.email || null,
          status: BusinessClaimStatus.PENDING,
          adminNotes: `[${ticketCode}] Kemitraan diajukan: ${partnershipData.partnershipType || 'Official Partner'}. Dokumen: ${partnershipData.legalDoc || '-'}. Catatan: ${partnershipData.notes || '-'}`,
        },
      });

      await tx.notification.create({
        data: {
          userId,
          title: 'Pengajuan Kemitraan Diterima',
          message: `Pengajuan kemitraan untuk "${existing.name}" (${ticketCode}) sedang ditinjau oleh admin pNongki!.`,
          type: 'business_claim',
          isRead: false,
          targetUrl: '#profile',
        },
      });

      return existing.id;
    });

    this.invalidateCatalogCache();
    return this.findOne(placeId);
  }

  async updatePartnershipStatus(
    idOrSlug: string,
    dto: ModeratePartnershipDto,
  ): Promise<PublicPlaceItem> {
    const isApproving =
      dto.partnershipStatus === PartnershipStatus.APPROVED ||
      Boolean(dto.isPartner);
    const targetPartnershipStatus = isApproving
      ? PartnershipStatus.APPROVED
      : dto.partnershipStatus;
    const noteSuffix = dto.notes ? ` Catatan Admin: ${dto.notes}` : '';

    const placeId = await this.prisma.$transaction(async (tx) => {
      const place = await tx.place.findUnique({
        where: resolvePlaceWhere(idOrSlug),
        select: {
          id: true,
          name: true,
          status: true,
          addedById: true,
          ownerId: true,
        },
      });

      if (!place) {
        throw new NotFoundException('Tempat tidak ditemukan.');
      }

      const claims = await tx.businessClaim.findMany({
        where: { placeId: place.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          userId: true,
          status: true,
          adminNotes: true,
        },
      });

      const pendingClaim = claims.find(
        (c) => c.status === BusinessClaimStatus.PENDING,
      );
      const primaryClaimantId =
        pendingClaim?.userId ??
        claims[0]?.userId ??
        place.ownerId ??
        place.addedById ??
        null;

      const candidateUserIds = new Set<string>();
      if (primaryClaimantId) candidateUserIds.add(primaryClaimantId);
      for (const claim of claims) {
        if (claim.userId) candidateUserIds.add(claim.userId);
      }
      if (place.ownerId) candidateUserIds.add(place.ownerId);
      if (place.addedById) candidateUserIds.add(place.addedById);

      if (targetPartnershipStatus === PartnershipStatus.APPROVED) {
        await tx.place.update({
          where: { id: place.id },
          data: {
            partnershipStatus: PartnershipStatus.APPROVED,
            isPartner: true,
            status: PlaceStatus.APPROVED,
            ownerId: primaryClaimantId,
          },
        });

        if (claims.length > 0) {
          await tx.businessClaim.updateMany({
            where: { placeId: place.id },
            data: {
              status: BusinessClaimStatus.APPROVED,
              ...(dto.notes ? { adminNotes: dto.notes } : {}),
            },
          });
        }

        const upgradeIds = Array.from(
          new Set(
            [
              primaryClaimantId,
              ...claims
                .filter((c) => c.status === BusinessClaimStatus.PENDING)
                .map((c) => c.userId),
            ].filter((uid): uid is string => Boolean(uid)),
          ),
        );

        if (upgradeIds.length > 0) {
          // Promote applicants atomically without downgrading existing ADMIN/SUPER_ADMIN users.
          await tx.user.updateMany({
            where: {
              id: { in: upgradeIds },
              role: UserRole.USER,
            },
            data: { role: UserRole.OWNER },
          });

          for (const uid of upgradeIds) {
            await tx.notification.create({
              data: {
                userId: uid,
                title: 'Kemitraan Resmi Disetujui',
                message: `Pengajuan kemitraan untuk "${place.name}" telah disetujui dan berstatus Mitra Resmi.${noteSuffix}`,
                type: 'business_claim',
                isRead: false,
                targetUrl: '#owner-dashboard',
              },
            });
          }
        }
      } else if (targetPartnershipStatus === PartnershipStatus.REJECTED) {
        await tx.place.update({
          where: { id: place.id },
          data: {
            partnershipStatus: PartnershipStatus.REJECTED,
            isPartner: false,
          },
        });

        await tx.businessClaim.updateMany({
          where: {
            placeId: place.id,
            status: BusinessClaimStatus.PENDING,
          },
          data: {
            status: BusinessClaimStatus.REJECTED,
            ...(dto.notes ? { adminNotes: dto.notes } : {}),
          },
        });

        await this.syncOwnerRolesInTx(tx, candidateUserIds);

        const notifyIds = Array.from(
          new Set(
            [
              primaryClaimantId,
              ...claims
                .filter((c) => c.status === BusinessClaimStatus.PENDING)
                .map((c) => c.userId),
            ].filter((uid): uid is string => Boolean(uid)),
          ),
        );
        for (const uid of notifyIds) {
          await tx.notification.create({
            data: {
              userId: uid,
              title: 'Pengajuan Kemitraan Ditolak',
              message: `Pengajuan kemitraan untuk "${place.name}" belum dapat disetujui.${noteSuffix}`,
              type: 'business_claim',
              isRead: false,
              targetUrl: '#profile',
            },
          });
        }
      } else {
        await tx.place.update({
          where: { id: place.id },
          data: {
            partnershipStatus: targetPartnershipStatus,
            isPartner: false,
            ...(targetPartnershipStatus === PartnershipStatus.NONE
              ? { ownerId: null }
              : {}),
          },
        });

        if (targetPartnershipStatus === PartnershipStatus.NONE) {
          await tx.businessClaim.updateMany({
            where: {
              placeId: place.id,
              status: BusinessClaimStatus.APPROVED,
            },
            data: {
              status: BusinessClaimStatus.REJECTED,
              ...(dto.notes ? { adminNotes: dto.notes } : {}),
            },
          });
          await this.syncOwnerRolesInTx(tx, candidateUserIds);
          if (primaryClaimantId) {
            await tx.notification.create({
              data: {
                userId: primaryClaimantId,
                title: 'Status Kemitraan Dicabut',
                message: `Status Mitra Resmi untuk "${place.name}" telah dinonaktifkan oleh admin.${noteSuffix}`,
                type: 'business_claim',
                isRead: false,
                targetUrl: '#profile',
              },
            });
          }
        }
      }

      return place.id;
    });

    this.invalidateCatalogCache();
    return this.findOne(placeId);
  }

  async deletePartnership(
    idOrSlug: string,
    actor: AuthenticatedUser,
    requestedUserId?: string,
  ): Promise<{ success: boolean; roleReverted: boolean }> {
    const isAdminActor =
      actor.role === UserRole.ADMIN || actor.role === UserRole.SUPER_ADMIN;

    const roleReverted = await this.prisma.$transaction(async (tx) => {
      const place = await tx.place.findUnique({
        where: resolvePlaceWhere(idOrSlug),
        select: { id: true, addedById: true, ownerId: true },
      });

      if (!place) {
        throw new NotFoundException('Tempat tidak ditemukan.');
      }

      const claims = await tx.businessClaim.findMany({
        where: { placeId: place.id },
        select: { id: true, userId: true },
      });

      const isClaimantOrOwner =
        place.addedById === actor.sub ||
        place.ownerId === actor.sub ||
        claims.some((c) => c.userId === actor.sub);

      if (!isAdminActor && !isClaimantOrOwner) {
        throw new ForbiddenException(
          'Anda tidak berwenang menghapus kemitraan tempat ini.',
        );
      }

      const affectedUserIds = new Set<string>();
      if (requestedUserId) affectedUserIds.add(requestedUserId);
      if (place.addedById) affectedUserIds.add(place.addedById);
      if (place.ownerId) affectedUserIds.add(place.ownerId);
      for (const claim of claims) {
        if (claim.userId) affectedUserIds.add(claim.userId);
      }

      await tx.businessClaim.deleteMany({ where: { placeId: place.id } });
      await tx.place.update({
        where: { id: place.id },
        data: {
          isPartner: false,
          partnershipStatus: PartnershipStatus.NONE,
          ownerId: null,
        },
      });

      return this.syncOwnerRolesInTx(
        tx,
        affectedUserIds,
        requestedUserId || actor.sub,
      );
    });

    this.invalidateCatalogCache();
    return { success: true, roleReverted };
  }

  async delete(
    idOrSlug: string,
    actor: AuthenticatedUser,
  ): Promise<DeletePlaceResponse> {
    const result = await this.prisma.$transaction(async (tx) => {
      const place = await tx.place.findUnique({
        where: resolvePlaceWhere(idOrSlug),
        select: { id: true, addedById: true, ownerId: true },
      });

      if (!place) {
        throw new NotFoundException('Tempat tidak ditemukan.');
      }

      const isAdminActor =
        actor.role === UserRole.ADMIN || actor.role === UserRole.SUPER_ADMIN;
      const isOriginalCreator =
        Boolean(place.addedById) && place.addedById === actor.sub;

      if (!isAdminActor && !isOriginalCreator) {
        throw new ForbiddenException(
          'Anda tidak berwenang menghapus tempat ini.',
        );
      }

      const affectedUserIds = new Set<string>();
      if (place.addedById) affectedUserIds.add(place.addedById);
      if (place.ownerId) affectedUserIds.add(place.ownerId);

      const claims = await tx.businessClaim.findMany({
        where: { placeId: place.id },
        select: { userId: true },
      });
      for (const claim of claims) {
        if (claim.userId) affectedUserIds.add(claim.userId);
      }

      await tx.businessClaim.deleteMany({ where: { placeId: place.id } });
      await tx.place.delete({ where: { id: place.id } });

      const roleReverted = await this.syncOwnerRolesInTx(
        tx,
        affectedUserIds,
        actor.sub,
      );

      return {
        deleted: true,
        success: true,
        placeId: place.id,
        roleReverted,
      };
    });

    this.invalidateCatalogCache();
    return result;
  }

  async findAdminPlaces(
    status?: string,
    partnershipStatus?: string,
  ): Promise<PublicPlaceItem[]> {
    const where: Prisma.PlaceWhereInput = {};
    const upperStatus = status?.trim().toUpperCase();
    if (
      upperStatus &&
      upperStatus !== 'ALL' &&
      Object.values(PlaceStatus).includes(upperStatus as PlaceStatus)
    ) {
      where.status = upperStatus as PlaceStatus;
    }

    const upperPartnership = partnershipStatus?.trim().toUpperCase();
    if (
      upperPartnership &&
      upperPartnership !== 'ALL' &&
      Object.values(PartnershipStatus).includes(
        upperPartnership as PartnershipStatus,
      )
    ) {
      where.partnershipStatus = upperPartnership as PartnershipStatus;
    }

    const rows = await this.prisma.place.findMany({
      where,
      include: {
        detail: true,
        addedBy: {
          select: { id: true, fullName: true, email: true },
        },
        owner: {
          select: { id: true, fullName: true, email: true },
        },
        businessClaims: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => {
      const latestClaim = row.businessClaims?.[0] ?? null;
      return {
        ...this.mapPrismaPlaceToPublicItem(row),
        addedByName: row.addedBy?.fullName ?? null,
        addedByEmail: row.addedBy?.email ?? null,
        ownerName: row.owner?.fullName ?? null,
        ownerEmail: row.owner?.email ?? null,
        latestClaim: latestClaim
          ? {
              id: latestClaim.id,
              businessName: latestClaim.businessName,
              contactPerson: latestClaim.contactPerson,
              whatsappNumber: latestClaim.whatsappNumber,
              socialMediaLink: latestClaim.socialMediaLink ?? null,
              status: String(latestClaim.status).toLowerCase(),
              adminNotes: latestClaim.adminNotes ?? null,
              applicantId: latestClaim.userId,
              applicantName: latestClaim.user?.fullName ?? null,
              applicantEmail: latestClaim.user?.email ?? null,
            }
          : null,
      };
    });
  }

  async updateStatus(
    idOrSlug: string,
    dto: ModeratePlaceDto,
  ): Promise<PublicPlaceItem & { moderationNote: string | null }> {
    const placeId = await this.prisma.$transaction(async (tx) => {
      const place = await tx.place.findUnique({
        where: resolvePlaceWhere(idOrSlug),
        select: {
          id: true,
          name: true,
          addedById: true,
          ownerId: true,
        },
      });

      if (!place) {
        throw new NotFoundException('Tempat tidak ditemukan.');
      }

      await tx.place.update({
        where: { id: place.id },
        data: { status: dto.status },
      });

      const recipientIds = Array.from(
        new Set(
          [place.addedById, place.ownerId].filter(
            (uid): uid is string => Boolean(uid),
          ),
        ),
      );

      if (recipientIds.length > 0 && dto.status !== PlaceStatus.PENDING) {
        const isApproved = dto.status === PlaceStatus.APPROVED;
        const noteSuffix = dto.notes ? ` Catatan Admin: ${dto.notes}` : '';
        const title = isApproved
          ? 'Pengajuan Tempat Disetujui'
          : 'Pengajuan Tempat Ditolak';
        const message = isApproved
          ? `Tempat "${place.name}" telah disetujui admin dan kini tayang di direktori pNongki!.${noteSuffix}`
          : `Pengajuan tempat "${place.name}" belum dapat disetujui admin.${noteSuffix}`;

        for (const uid of recipientIds) {
          await tx.notification.create({
            data: {
              userId: uid,
              title,
              message,
              type: isApproved ? 'place_approved' : 'place_rejected',
              isRead: false,
              targetUrl: isApproved ? '#explore' : '#profile',
            },
          });
        }
      }

      return place.id;
    });

    this.invalidateCatalogCache();
    const updated = await this.findOne(placeId);
    return {
      ...updated,
      moderationNote: dto.notes ?? null,
    };
  }

  async findPlaceReviews(idOrSlug: string): Promise<PlaceReviewItem[]> {
    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      select: { id: true },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    const ratings = await this.prisma.rating.findMany({
      where: { placeId: place.id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            campus: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ratings.map((row) => this.mapPrismaReviewToItem(row));
  }

  async upsertPlaceReview(
    idOrSlug: string,
    userId: string,
    dto: UpsertReviewDto,
  ): Promise<UpsertPlaceReviewResponse> {
    const result = await this.prisma.$transaction(async (tx) => {
      const place = await tx.place.findUnique({
        where: resolvePlaceWhere(idOrSlug),
        select: { id: true },
      });

      if (!place) {
        throw new NotFoundException('Tempat tidak ditemukan.');
      }

      const existing = await tx.rating.findUnique({
        where: {
          placeId_userId: {
            placeId: place.id,
            userId,
          },
        },
        select: { id: true },
      });

      const photoUrls = dto.photoUrls ?? [];
      let savedReview: any;
      let xpAwarded = 0;
      let pointsAwarded = 0;
      let gamificationTotals: {
        xpPoints: number;
        pointsBalance: number;
        badgeId: string | null;
      };

      if (existing) {
        savedReview = await tx.rating.update({
          where: {
            placeId_userId: {
              placeId: place.id,
              userId,
            },
          },
          data: {
            score: dto.score,
            reviewText: dto.reviewText,
            ...(dto.photoUrls !== undefined ? { photoUrls } : {}),
            ...(dto.visitWith !== undefined ? { visitWith: dto.visitWith } : {}),
            ...(dto.facilityScore !== undefined ? { facilityScore: dto.facilityScore } : {}),
            ...(dto.atmosphereScore !== undefined
              ? { atmosphereScore: dto.atmosphereScore }
              : {}),
            ...(dto.valueScore !== undefined ? { valueScore: dto.valueScore } : {}),
            ...(dto.serviceScore !== undefined ? { serviceScore: dto.serviceScore } : {}),
          },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                campus: true,
                role: true,
              },
            },
          },
        });

        const currentUser = await tx.user.findUnique({
          where: { id: userId },
          select: { xpPoints: true, pointsBalance: true, badgeId: true },
        });
        gamificationTotals = currentUser ?? {
          xpPoints: 0,
          pointsBalance: 0,
          badgeId: null,
        };
      } else {
        savedReview = await tx.rating.create({
          data: {
            placeId: place.id,
            userId,
            score: dto.score,
            reviewText: dto.reviewText,
            photoUrls,
            visitWith: dto.visitWith ?? null,
            facilityScore: dto.facilityScore ?? null,
            atmosphereScore: dto.atmosphereScore ?? null,
            valueScore: dto.valueScore ?? null,
            serviceScore: dto.serviceScore ?? null,
          },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                campus: true,
                role: true,
              },
            },
          },
        });

        gamificationTotals = await this.gamificationService.awardContribution(
          tx,
          userId,
          XP_REWARDS.REVIEW,
          XP_REWARDS.REVIEW,
        );
        xpAwarded = XP_REWARDS.REVIEW;
        pointsAwarded = XP_REWARDS.REVIEW;
      }

      const badge = gamificationTotals.badgeId
        ? await tx.badge.findUnique({
            where: { id: gamificationTotals.badgeId },
            select: {
              id: true,
              name: true,
              tierName: true,
              minXp: true,
              maxXp: true,
              icon: true,
              badgeColor: true,
            },
          })
        : null;

      const placeRating =
        await this.gamificationService.recalculatePlaceRating(tx, place.id);

      return {
        review: this.mapPrismaReviewToItem(savedReview),
        isUpdated: Boolean(existing),
        placeRating,
        gamification: {
          xpAwarded,
          pointsAwarded,
          xpPoints: gamificationTotals.xpPoints,
          pointsBalance: gamificationTotals.pointsBalance,
          badgeId: gamificationTotals.badgeId,
          badge,
        },
      };
    });

    this.invalidateCatalogCache();
    return result;
  }

  async deleteMyPlaceReview(
    idOrSlug: string,
    userId: string,
  ): Promise<DeletePlaceReviewResponse> {
    const result = await this.prisma.$transaction(async (tx) => {
      const place = await tx.place.findUnique({
        where: resolvePlaceWhere(idOrSlug),
        select: { id: true },
      });

      if (!place) {
        throw new NotFoundException('Tempat tidak ditemukan.');
      }

      const existing = await tx.rating.findUnique({
        where: {
          placeId_userId: {
            placeId: place.id,
            userId,
          },
        },
        select: { id: true },
      });

      if (!existing) {
        throw new NotFoundException(
          'Ulasan Anda pada tempat ini tidak ditemukan.',
        );
      }

      await tx.rating.delete({
        where: {
          placeId_userId: {
            placeId: place.id,
            userId,
          },
        },
      });

      const placeRating =
        await this.gamificationService.recalculatePlaceRating(tx, place.id);

      return {
        deleted: true,
        placeId: place.id,
        placeRating,
      };
    });

    this.invalidateCatalogCache();
    return result;
  }

  async findPlaceReservations(
    idOrSlug: string,
    actor: AuthenticatedUser,
    query: QueryReservationsDto = {},
  ): Promise<ReservationItem[]> {
    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      select: { id: true, ownerId: true },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    this.assertOwnerOrAdmin(
      place,
      actor,
      'Anda tidak berwenang melihat daftar reservasi tempat ini.',
    );

    const reservations = await this.prisma.reservation.findMany({
      where: {
        placeId: place.id,
        ...(query.status ? { status: query.status } : {}),
        ...(query.date ? { reservationDate: query.date } : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            campus: true,
            phoneNumber: true,
          },
        },
      },
      orderBy: [
        { reservationDate: 'desc' },
        { reservationTime: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    return reservations.map((row) => this.mapPrismaReservationToItem(row));
  }

  async createReservation(
    idOrSlug: string,
    userId: string,
    dto: CreateReservationDto,
  ): Promise<ReservationItem> {
    const reservationDate = (dto.reservationDate || dto.date || '').trim();
    const reservationTime = (dto.reservationTime || dto.time || '').trim();
    if (!reservationDate || !reservationTime) {
      throw new BadRequestException(
        'Tanggal dan jam reservasi wajib diisi.',
      );
    }

    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      select: { id: true },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        campus: true,
        phoneNumber: true,
      },
    });

    const guestName = dto.guestName?.trim() || user?.fullName || 'Tamu';
    const campus = dto.campus?.trim() || user?.campus || null;
    const phone = dto.phone?.trim() || user?.phoneNumber || '-';

    const areaLabel = dto.seatingArea
      ? SEATING_AREA_LABELS[dto.seatingArea.toLowerCase()] || dto.seatingArea
      : '';
    const extraNotes = dto.specialRequests?.trim() || '';
    const composedNeeds =
      dto.needs?.trim() ||
      [areaLabel, extraNotes].filter(Boolean).join(' - ') ||
      null;

    const created = await this.prisma.reservation.create({
      data: {
        placeId: place.id,
        userId,
        guestName,
        campus,
        phone,
        reservationDate,
        reservationTime,
        guestsCount: dto.guestsCount,
        needs: composedNeeds,
        status: ReservationStatus.CONFIRMED,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            campus: true,
            phoneNumber: true,
          },
        },
      },
    });

    return this.mapPrismaReservationToItem(created);
  }

  async updateReservationStatus(
    idOrSlug: string,
    resId: string,
    actor: AuthenticatedUser,
    dto: UpdateReservationStatusDto,
  ): Promise<ReservationItem> {
    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      select: { id: true, ownerId: true },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    this.assertOwnerOrAdmin(
      place,
      actor,
      'Anda tidak berwenang mengubah status reservasi tempat ini.',
    );

    const cleanResId = String(resId || '').trim();
    if (!UUID_REGEX.test(cleanResId)) {
      throw new NotFoundException('Reservasi tidak ditemukan.');
    }

    const existing = await this.prisma.reservation.findFirst({
      where: {
        id: cleanResId,
        placeId: place.id,
      },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Reservasi tidak ditemukan.');
    }

    const updated = await this.prisma.reservation.update({
      where: { id: cleanResId },
      data: { status: dto.status },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            campus: true,
            phoneNumber: true,
          },
        },
      },
    });

    return this.mapPrismaReservationToItem(updated);
  }

  async replyToReview(
    idOrSlug: string,
    reviewId: string,
    actor: AuthenticatedUser,
    dto: ReplyReviewDto,
  ): Promise<PlaceReviewItem> {
    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      select: { id: true, ownerId: true },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    this.assertOwnerOrAdmin(
      place,
      actor,
      'Anda tidak berwenang membalas ulasan pada tempat ini.',
    );

    const cleanReviewId = String(reviewId || '').trim();
    if (!UUID_REGEX.test(cleanReviewId)) {
      throw new NotFoundException('Ulasan tidak ditemukan.');
    }

    const existing = await this.prisma.rating.findFirst({
      where: {
        id: cleanReviewId,
        placeId: place.id,
      },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Ulasan tidak ditemukan.');
    }

    const updated = await this.prisma.rating.update({
      where: { id: cleanReviewId },
      data: {
        ownerReply: dto.ownerReply,
        ownerRepliedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            campus: true,
            role: true,
          },
        },
      },
    });

    return this.mapPrismaReviewToItem(updated);
  }

  async findPlacePromotions(
    idOrSlug: string,
    actor: AuthenticatedUser,
  ): Promise<PromotionItem[]> {
    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      select: { id: true, name: true, ownerId: true },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    this.assertOwnerOrAdmin(
      place,
      actor,
      'Anda tidak berwenang melihat riwayat promosi tempat ini.',
    );

    const rows = await this.prisma.promotion.findMany({
      where: { placeId: place.id },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => this.mapPrismaPromotionToItem(row, place.name));
  }

  async createPromotion(
    idOrSlug: string,
    actor: AuthenticatedUser,
    dto: CreatePromotionDto,
  ): Promise<PromotionItem> {
    const place = await this.prisma.place.findUnique({
      where: resolvePlaceWhere(idOrSlug),
      select: { id: true, name: true, ownerId: true },
    });

    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    this.assertOwnerOrAdmin(
      place,
      actor,
      'Anda tidak berwenang mengajukan promosi untuk tempat ini.',
    );

    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException(
        'Format tanggal mulai atau tanggal berakhir promosi tidak valid.',
      );
    }

    if (end.getTime() < start.getTime()) {
      throw new BadRequestException(
        'Tanggal berakhir promosi tidak boleh lebih awal dari tanggal mulai.',
      );
    }

    const created = await this.prisma.promotion.create({
      data: {
        placeId: place.id,
        ownerId: actor.sub,
        title: dto.title,
        subtitle: dto.subtitle ?? null,
        bannerUrl: dto.bannerUrl,
        targetUrl: dto.targetUrl ?? null,
        startDate: start,
        endDate: end,
        status: PromotionStatus.PENDING,
      },
    });

    return this.mapPrismaPromotionToItem(created, place.name);
  }

  async findAdminReviews(search?: string): Promise<AdminPlaceReviewItem[]> {
    const cleanSearch = String(search || '').trim();
    const rows = await this.prisma.rating.findMany({
      where: cleanSearch
        ? {
            OR: [
              { reviewText: { contains: cleanSearch, mode: 'insensitive' } },
              { user: { fullName: { contains: cleanSearch, mode: 'insensitive' } } },
              { user: { email: { contains: cleanSearch, mode: 'insensitive' } } },
              { place: { name: { contains: cleanSearch, mode: 'insensitive' } } },
            ],
          }
        : undefined,
      include: {
        place: { select: { id: true, name: true, slug: true } },
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            campus: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      ...this.mapPrismaReviewToItem(row),
      placeName: row.place?.name ?? 'Tempat',
      placeSlug: row.place?.slug ?? null,
      userEmail: row.user?.email ?? '-',
    }));
  }

  async deleteAdminReview(
    reviewId: string,
  ): Promise<DeletePlaceReviewResponse & { reviewId: string }> {
    const cleanReviewId = String(reviewId || '').trim();
    if (!UUID_REGEX.test(cleanReviewId)) {
      throw new NotFoundException('Ulasan tidak ditemukan.');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.rating.findUnique({
        where: { id: cleanReviewId },
        select: { id: true, placeId: true },
      });

      if (!existing) {
        throw new NotFoundException('Ulasan tidak ditemukan.');
      }

      await tx.rating.delete({ where: { id: cleanReviewId } });
      const placeRating =
        await this.gamificationService.recalculatePlaceRating(tx, existing.placeId);

      return {
        deleted: true,
        reviewId: cleanReviewId,
        placeId: existing.placeId,
        placeRating,
      };
    });

    this.invalidateCatalogCache();
    return result;
  }

  async findActivePromotions(): Promise<PromotionItem[]> {
    const wibTodayStr = new Date(Date.now() + 7 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const startOfTodayUtc = new Date(`${wibTodayStr}T00:00:00.000Z`);
    const endOfTodayUtc = new Date(`${wibTodayStr}T23:59:59.999Z`);

    const activePromos = await this.prisma.promotion.findMany({
      where: {
        isFallback: false,
        status: PromotionStatus.APPROVED,
        startDate: { lte: endOfTodayUtc },
        endDate: { gte: startOfTodayUtc },
      },
      include: {
        place: { select: { name: true, slug: true, city: true } },
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    });

    if (activePromos.length > 0) {
      return activePromos.map((row) => this.mapPrismaPromotionToItem(row));
    }

    const fallbackRows = await this.prisma.promotion.findMany({
      where: {
        isFallback: true,
        status: PromotionStatus.APPROVED,
      },
      include: {
        place: { select: { name: true, slug: true, city: true } },
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    });

    return fallbackRows.map((row) => this.mapPrismaPromotionToItem(row));
  }

  async findAdminPromotions(
    status?: string,
    search?: string,
  ): Promise<PromotionItem[]> {
    let statusFilter: PromotionStatus | undefined;
    const normalized = String(status || '').trim().toUpperCase();
    if (normalized && normalized !== 'ALL') {
      if (
        normalized === PromotionStatus.PENDING ||
        normalized === PromotionStatus.APPROVED ||
        normalized === PromotionStatus.REJECTED ||
        normalized === PromotionStatus.EXPIRED
      ) {
        statusFilter = normalized as PromotionStatus;
      } else {
        throw new BadRequestException('Filter status banner promosi tidak valid.');
      }
    }

    const cleanSearch = String(search || '').trim();
    const rows = await this.prisma.promotion.findMany({
      where: {
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(cleanSearch
          ? {
              OR: [
                { title: { contains: cleanSearch, mode: 'insensitive' } },
                { subtitle: { contains: cleanSearch, mode: 'insensitive' } },
                { place: { name: { contains: cleanSearch, mode: 'insensitive' } } },
                { owner: { fullName: { contains: cleanSearch, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        place: { select: { name: true, slug: true, city: true } },
        owner: { select: { fullName: true, email: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    return rows.map((row) => this.mapPrismaPromotionToItem(row));
  }

  async createAdminPromotion(
    actor: AuthenticatedUser,
    dto: CreateAdminPromotionDto,
  ): Promise<PromotionItem> {
    const isFallback = Boolean(dto.isFallback);
    const placeId = dto.placeId ?? null;

    let place: { id: string; name: string; ownerId: string | null } | null = null;
    if (placeId) {
      place = await this.prisma.place.findUnique({
        where: { id: placeId },
        select: { id: true, name: true, ownerId: true },
      });
      if (!place) {
        throw new NotFoundException('Tempat terkait banner tidak ditemukan.');
      }
    }

    if (!isFallback && (!dto.startDate || !dto.endDate)) {
      throw new BadRequestException(
        'Tanggal mulai dan berakhir wajib diisi untuk banner promosi.',
      );
    }

    const todayStr = new Date(Date.now() + 7 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const start = dto.startDate
      ? new Date(dto.startDate)
      : new Date(`${todayStr}T00:00:00.000Z`);
    const end = dto.endDate
      ? new Date(dto.endDate)
      : new Date('2099-12-31T23:59:59.999Z');

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException('Format tanggal banner promosi tidak valid.');
    }
    if (end.getTime() < start.getTime()) {
      throw new BadRequestException(
        'Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.',
      );
    }

    const created = await this.prisma.promotion.create({
      data: {
        placeId: place?.id ?? null,
        ownerId: place?.ownerId ?? actor.sub,
        title: dto.title,
        subtitle: dto.subtitle ?? null,
        bannerUrl: dto.bannerUrl,
        targetUrl: dto.targetUrl ?? null,
        startDate: start,
        endDate: end,
        isFallback,
        status: dto.status ?? PromotionStatus.APPROVED,
      },
      include: {
        place: { select: { name: true, slug: true, city: true } },
        owner: { select: { fullName: true, email: true } },
      },
    });

    return this.mapPrismaPromotionToItem(created, place?.name ?? '');
  }

  async updateAdminPromotion(
    promoId: string,
    dto: UpdateAdminPromotionDto,
  ): Promise<PromotionItem> {
    const cleanId = String(promoId || '').trim();
    if (!UUID_REGEX.test(cleanId)) {
      throw new NotFoundException('Banner promosi tidak ditemukan.');
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.promotion.findUnique({
        where: { id: cleanId },
        include: {
          place: { select: { name: true, slug: true, city: true } },
        },
      });
      if (!existing) {
        throw new NotFoundException('Banner promosi tidak ditemukan.');
      }

      const nextIsFallback =
        dto.isFallback !== undefined ? Boolean(dto.isFallback) : existing.isFallback;

      if (dto.placeId !== undefined && dto.placeId !== null) {
        const placeExists = await tx.place.findUnique({
          where: { id: dto.placeId },
          select: { id: true },
        });
        if (!placeExists) {
          throw new NotFoundException('Tempat terkait banner tidak ditemukan.');
        }
      }

      const nextStart = dto.startDate ? new Date(dto.startDate) : existing.startDate;
      const nextEnd = dto.endDate ? new Date(dto.endDate) : existing.endDate;
      if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime())) {
        throw new BadRequestException('Format tanggal banner promosi tidak valid.');
      }
      if (nextEnd.getTime() < nextStart.getTime()) {
        throw new BadRequestException(
          'Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.',
        );
      }

      const updated = await tx.promotion.update({
        where: { id: cleanId },
        data: {
          ...(dto.placeId !== undefined ? { placeId: dto.placeId } : {}),
          ...(dto.isFallback !== undefined ? { isFallback: nextIsFallback } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.adminNotes !== undefined ? { adminNotes: dto.adminNotes } : {}),
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.subtitle !== undefined ? { subtitle: dto.subtitle } : {}),
          ...(dto.bannerUrl !== undefined ? { bannerUrl: dto.bannerUrl } : {}),
          ...(dto.targetUrl !== undefined ? { targetUrl: dto.targetUrl } : {}),
          ...(dto.startDate !== undefined ? { startDate: nextStart } : {}),
          ...(dto.endDate !== undefined ? { endDate: nextEnd } : {}),
        },
        include: {
          place: { select: { name: true, slug: true, city: true } },
          owner: { select: { fullName: true, email: true } },
        },
      });

      if (
        !nextIsFallback &&
        updated.placeId &&
        dto.status &&
        dto.status !== existing.status &&
        (dto.status === PromotionStatus.APPROVED ||
          dto.status === PromotionStatus.REJECTED)
      ) {
        const isApproved = dto.status === PromotionStatus.APPROVED;
        await tx.notification.create({
          data: {
            userId: existing.ownerId,
            title: isApproved
              ? 'Banner Promosi Disetujui'
              : 'Pengajuan Banner Promosi Ditolak',
            message: isApproved
              ? `Banner "${updated.title}" untuk ${updated.place?.name || 'tempat Anda'} disetujui Admin dan siap tampil sesuai jadwal.`
              : `Banner "${updated.title}" ditolak oleh Admin.${dto.adminNotes ? ` Catatan: ${dto.adminNotes}` : ''}`,
            type: 'promotion_moderation',
            isRead: false,
            targetUrl: '#owner-dashboard',
          },
        });
      }

      return this.mapPrismaPromotionToItem(updated);
    });
  }

  async deleteAdminPromotion(
    promoId: string,
  ): Promise<{ deleted: boolean; id: string }> {
    const cleanId = String(promoId || '').trim();
    if (!UUID_REGEX.test(cleanId)) {
      throw new NotFoundException('Banner promosi tidak ditemukan.');
    }

    const existing = await this.prisma.promotion.findUnique({
      where: { id: cleanId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Banner promosi tidak ditemukan.');
    }

    await this.prisma.promotion.delete({ where: { id: cleanId } });
    return { deleted: true, id: cleanId };
  }
}

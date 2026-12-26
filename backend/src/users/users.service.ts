import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessClaimStatus,
  PartnershipStatus,
  PostType,
  Prisma,
  UserRole,
} from '@prisma/client';
import { hash } from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import type { AuthBadgeResponse, AuthenticatedUser } from '../auth/auth.types.js';
import { XP_REWARDS } from '../gamification/gamification.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateAdminUserDto } from './dto/create-admin-user.dto.js';
import type { CreateBusinessClaimDto } from './dto/create-business-claim.dto.js';
import type { NotificationActionDto } from './dto/notification-action.dto.js';
import type { QueryAdminUsersDto } from './dto/query-admin-users.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import type { UpdateUserStatusDto } from './dto/update-user-status.dto.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const USER_PROFILE_INCLUDE = {
  badge: {
    select: {
      id: true,
      name: true,
      tierName: true,
      minXp: true,
      maxXp: true,
      icon: true,
      badgeColor: true,
    },
  },
} satisfies Prisma.UserInclude;

export interface UserProfileResponse {
  id: string;
  name: string;
  fullName: string;
  email: string;
  phone: string;
  phoneNumber: string | null;
  campus: string;
  role: string;
  roleCode: UserRole;
  isActive: boolean;
  xpPoints: number;
  pointsBalance: number;
  pointsExpiry: string;
  avatarUrl: string | null;
  badgeId: string | null;
  badge: AuthBadgeResponse | null;
  createdAt: string;
}

export interface ActivityLogItem {
  id: string;
  activity: string;
  xp: string;
  point: string;
  time: string;
  timestamp: number;
}

export interface UserActivityResponse {
  placesCount: number;
  reviewsCount: number;
  hangoutsCount: number;
  threadsCount: number;
  logs: ActivityLogItem[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  description: string;
  type: string;
  icon: string;
  isRead: boolean;
  isUnread: boolean;
  targetUrl: string | null;
  timeAgo: string;
  createdAt: string;
}

export interface BusinessClaimItem {
  id: string;
  ticketCode: string;
  placeId: string | null;
  businessName: string;
  placeCover: string | null;
  placeAddress: string | null;
  category: string;
  categories?: string[];
  contactPerson: string;
  whatsappNumber: string;
  socialMediaLink: string | null;
  status: 'pending' | 'approved' | 'rejected';
  partnership_status: 'pending' | 'approved' | 'rejected';
  partnershipStatus: 'pending' | 'approved' | 'rejected';
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  isPartner: boolean;
}

function formatAgo(dateInput: Date | string): string {
  const timestamp = new Date(dateInput).getTime();
  if (!Number.isFinite(timestamp)) return 'Baru saja';
  const diffMins = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} menit lalu`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return new Date(timestamp).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

function formatPointsExpiry(expiry: Date | null): string {
  if (!expiry) return '31 Desember 2026';
  const date = expiry instanceof Date ? expiry : new Date(expiry);
  if (Number.isNaN(date.getTime())) return '31 Desember 2026';
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function resolveNotificationIcon(type: string, title: string): string {
  const lowerType = String(type || '').toLowerCase();
  const lowerTitle = String(title || '').toLowerCase();
  if (lowerTitle.includes('ditolak') || lowerType.includes('reject')) {
    return 'cancel';
  }
  if (lowerType.includes('reward') || lowerType.includes('claim')) {
    return 'redeem';
  }
  if (lowerType.includes('business') || lowerType.includes('partner')) {
    return 'handshake';
  }
  if (lowerType.includes('place') || lowerTitle.includes('disetujui')) {
    return 'verified';
  }
  if (lowerType.includes('like')) {
    return 'favorite';
  }
  if (lowerType.includes('comment') || lowerType.includes('reply')) {
    return 'reply';
  }
  return 'notifications';
}

function extractUniqueNotifIds(dto: NotificationActionDto): string[] {
  const ids = new Set<string>();
  if (dto.notifId) ids.add(dto.notifId);
  if (Array.isArray(dto.notifIds)) {
    for (const id of dto.notifIds) {
      if (id) ids.add(id);
    }
  }
  return Array.from(ids);
}

function buildBusinessClaimNotes(dto: CreateBusinessClaimDto, ticketCode: string): string {
  const segments = [`[${ticketCode}]`, 'Kemitraan diajukan'];
  if (dto.partnershipType) segments.push(`Layanan: ${dto.partnershipType}`);
  if (dto.legalDoc) segments.push(`Dokumen: ${dto.legalDoc}`);
  if (dto.proofUrl) segments.push(`Bukti: ${dto.proofUrl}`);
  if (dto.notes) segments.push(`Catatan: ${dto.notes}`);
  return segments.join(' | ');
}

@Injectable()
export class UsersService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private async toProfileResponse(
    user: Prisma.UserGetPayload<{ include: typeof USER_PROFILE_INCLUDE }>,
  ): Promise<UserProfileResponse> {
    let badge = user.badge ?? null;
    if (!badge) {
      badge = await this.prisma.badge.findFirst({
        where: { minXp: { lte: user.xpPoints } },
        orderBy: { minXp: 'desc' },
        select: USER_PROFILE_INCLUDE.badge.select,
      });
    }

    const createdAt =
      user.createdAt instanceof Date
        ? user.createdAt
        : new Date(user.createdAt);

    return {
      id: user.id,
      name: user.fullName,
      fullName: user.fullName,
      email: user.email,
      phone: user.phoneNumber ?? '',
      phoneNumber: user.phoneNumber ?? null,
      campus: user.campus,
      role: user.role.toLowerCase(),
      roleCode: user.role,
      isActive: user.isActive,
      xpPoints: user.xpPoints,
      pointsBalance: user.pointsBalance,
      pointsExpiry: formatPointsExpiry(user.pointsExpiry),
      avatarUrl: user.avatarUrl ?? null,
      badgeId: badge?.id ?? user.badgeId ?? null,
      badge,
      createdAt: createdAt.toISOString(),
    };
  }

  async getProfile(userId: string): Promise<UserProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: USER_PROFILE_INCLUDE,
    });

    if (!user) {
      throw new NotFoundException('Profil pengguna tidak ditemukan.');
    }

    return this.toProfileResponse(user);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<UserProfileResponse> {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Profil pengguna tidak ditemukan.');
    }

    const data: Prisma.UserUpdateInput = {};
    const nextName = dto.fullName ?? dto.name;
    if (nextName !== undefined) {
      data.fullName = nextName;
    }

    const nextPhone = dto.phoneNumber !== undefined ? dto.phoneNumber : dto.phone;
    if (nextPhone !== undefined) {
      data.phoneNumber = nextPhone;
    }

    if (dto.campus !== undefined) {
      data.campus = dto.campus;
    }

    if (dto.avatarUrl !== undefined) {
      data.avatarUrl = dto.avatarUrl;
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data,
      include: USER_PROFILE_INCLUDE,
    });

    return this.toProfileResponse(updated);
  }

  async getUserActivity(userId: string): Promise<UserActivityResponse> {
    const [
      placesCount,
      reviewsCount,
      hangoutsCount,
      threadsCount,
      places,
      ratings,
      posts,
      claims,
    ] = await Promise.all([
      this.prisma.place.count({ where: { addedById: userId } }),
      this.prisma.rating.count({ where: { userId } }),
      this.prisma.post.count({
        where: { userId, postType: PostType.HANGOUT },
      }),
      this.prisma.post.count({
        where: { userId, postType: PostType.THREAD },
      }),
      this.prisma.place.findMany({
        where: { addedById: userId },
        select: { id: true, name: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.rating.findMany({
        where: { userId },
        select: {
          id: true,
          createdAt: true,
          place: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.post.findMany({
        where: { userId },
        select: {
          id: true,
          postType: true,
          content: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.rewardClaim.findMany({
        where: { userId },
        select: {
          id: true,
          createdAt: true,
          reward: { select: { title: true, pointCost: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    const logs: ActivityLogItem[] = [];

    for (const p of places) {
      logs.push({
        id: `place-${p.id}`,
        activity: `Menambahkan spot baru: ${p.name}`,
        xp: `+${XP_REWARDS.ADD_PLACE} XP`,
        point: `+${XP_REWARDS.ADD_PLACE} Poin`,
        time: formatAgo(p.createdAt),
        timestamp: new Date(p.createdAt).getTime(),
      });
    }

    for (const r of ratings) {
      logs.push({
        id: `rating-${r.id}`,
        activity: `Menulis ulasan & rating di ${r.place?.name || 'Spot Nongki'}`,
        xp: `+${XP_REWARDS.REVIEW} XP`,
        point: `+${XP_REWARDS.REVIEW} Poin`,
        time: formatAgo(r.createdAt),
        timestamp: new Date(r.createdAt).getTime(),
      });
    }

    for (const post of posts) {
      const isHangout = post.postType === PostType.HANGOUT;
      const snippet =
        post.content.length > 35
          ? `${post.content.slice(0, 35)}...`
          : post.content;
      const xpAmount = isHangout ? XP_REWARDS.HANGOUT_POST : XP_REWARDS.POST;
      logs.push({
        id: `post-${post.id}`,
        activity: isHangout
          ? `Ajak Nongkrong: ${snippet}`
          : `Utas Diskusi: ${snippet}`,
        xp: `+${xpAmount} XP`,
        point: `+${XP_REWARDS.POST} Poin`,
        time: formatAgo(post.createdAt),
        timestamp: new Date(post.createdAt).getTime(),
      });
    }

    for (const claim of claims) {
      logs.push({
        id: `claim-${claim.id}`,
        activity: `Menukarkan hadiah: ${claim.reward?.title || 'Voucer/Merchandise'}`,
        xp: 'Klaim Hadiah',
        point: `-${claim.reward?.pointCost ?? 0} Poin`,
        time: formatAgo(claim.createdAt),
        timestamp: new Date(claim.createdAt).getTime(),
      });
    }

    logs.sort((a, b) => b.timestamp - a.timestamp);

    return {
      placesCount,
      reviewsCount,
      hangoutsCount,
      threadsCount,
      logs: logs.slice(0, 15),
    };
  }

  async getFavorites(userId: string): Promise<string[]> {
    const favorites = await this.prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { placeId: true },
    });
    return favorites.map((item) => item.placeId);
  }

  async toggleFavorite(
    userId: string,
    placeId: string,
  ): Promise<{ placeId: string; isFavorited: boolean; favorites: string[] }> {
    const place = await this.prisma.place.findUnique({
      where: { id: placeId },
      select: { id: true },
    });
    if (!place) {
      throw new NotFoundException('Tempat tidak ditemukan.');
    }

    const existing = await this.prisma.favorite.findUnique({
      where: { userId_placeId: { userId, placeId } },
      select: { placeId: true },
    });

    let isFavorited: boolean;
    if (existing) {
      await this.prisma.favorite.delete({
        where: { userId_placeId: { userId, placeId } },
      });
      isFavorited = false;
    } else {
      await this.prisma.favorite.create({
        data: { userId, placeId },
      });
      isFavorited = true;
    }

    const favorites = await this.getFavorites(userId);
    return { placeId, isFavorited, favorites };
  }

  async clearFavorites(
    userId: string,
  ): Promise<{ success: boolean; favorites: string[] }> {
    await this.prisma.favorite.deleteMany({
      where: { userId },
    });
    return { success: true, favorites: [] };
  }

  async getNotifications(userId: string): Promise<NotificationItem[]> {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return rows.map((row) => {
      const createdAt =
        row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt);
      return {
        id: row.id,
        title: row.title,
        message: row.message,
        description: row.message,
        type: row.type,
        icon: resolveNotificationIcon(row.type, row.title),
        isRead: row.isRead,
        isUnread: !row.isRead,
        targetUrl: row.targetUrl ?? null,
        timeAgo: formatAgo(createdAt),
        createdAt: createdAt.toISOString(),
      };
    });
  }

  async markNotificationRead(
    userId: string,
    dto: NotificationActionDto,
  ): Promise<{ success: boolean; updatedCount: number }> {
    const ids = extractUniqueNotifIds(dto);
    if (!dto.markAll && ids.length === 0) {
      return { success: true, updatedCount: 0 };
    }

    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
        ...(dto.markAll ? {} : { id: { in: ids } }),
      },
      data: { isRead: true },
    });

    return { success: true, updatedCount: result.count };
  }

  async markSingleNotificationRead(
    userId: string,
    notifId: string,
  ): Promise<{ success: boolean; updatedCount: number }> {
    if (!UUID_REGEX.test(notifId)) {
      throw new BadRequestException('ID notifikasi harus berupa UUID valid.');
    }

    const result = await this.prisma.notification.updateMany({
      where: { id: notifId, userId },
      data: { isRead: true },
    });

    if (result.count === 0) {
      throw new NotFoundException('Notifikasi tidak ditemukan.');
    }

    return { success: true, updatedCount: result.count };
  }

  async deleteNotification(
    userId: string,
    dto: NotificationActionDto,
  ): Promise<{ success: boolean; deletedCount: number }> {
    const ids = extractUniqueNotifIds(dto);
    if (!dto.deleteAll && ids.length === 0) {
      return { success: true, deletedCount: 0 };
    }

    const result = await this.prisma.notification.deleteMany({
      where: {
        userId,
        ...(dto.deleteAll ? {} : { id: { in: ids } }),
      },
    });

    return { success: true, deletedCount: result.count };
  }

  async deleteSingleNotification(
    userId: string,
    notifId: string,
  ): Promise<{ success: boolean; deletedCount: number }> {
    if (!UUID_REGEX.test(notifId)) {
      throw new BadRequestException('ID notifikasi harus berupa UUID valid.');
    }

    const result = await this.prisma.notification.deleteMany({
      where: { id: notifId, userId },
    });

    if (result.count === 0) {
      throw new NotFoundException('Notifikasi tidak ditemukan.');
    }

    return { success: true, deletedCount: result.count };
  }

  async submitBusinessClaim(
    userId: string,
    dto: CreateBusinessClaimDto,
  ): Promise<{
    success: boolean;
    message: string;
    claimId: string;
    ticketCode: string;
    notification: { id: string; title: string; message: string; createdAt: string };
  }> {
    const ticketCode = `PTR-${randomBytes(3).toString('hex').toUpperCase()}`;
    const adminNotes = buildBusinessClaimNotes(dto, ticketCode);

    const result = await this.prisma.$transaction(async (tx) => {
      let resolvedBusinessName = dto.businessName;

      if (dto.placeId) {
        const place = await tx.place.findUnique({
          where: { id: dto.placeId },
          select: { id: true, name: true, partnershipStatus: true },
        });

        if (!place) {
          throw new NotFoundException('Tempat usaha tidak ditemukan.');
        }

        resolvedBusinessName = dto.businessName || place.name;

        const existingActiveClaim = await tx.businessClaim.findFirst({
          where: {
            userId,
            placeId: dto.placeId,
            status: {
              in: [BusinessClaimStatus.PENDING, BusinessClaimStatus.APPROVED],
            },
          },
          select: { id: true },
        });

        if (existingActiveClaim) {
          throw new ConflictException(
            'Anda sudah memiliki pengajuan klaim bisnis yang aktif untuk tempat ini.',
          );
        }

        if (
          place.partnershipStatus === PartnershipStatus.NONE ||
          place.partnershipStatus === PartnershipStatus.REJECTED
        ) {
          await tx.place.update({
            where: { id: dto.placeId },
            data: { partnershipStatus: PartnershipStatus.PENDING },
          });
        }
      }

      const claim = await tx.businessClaim.create({
        data: {
          userId,
          placeId: dto.placeId ?? null,
          businessName: resolvedBusinessName,
          contactPerson: dto.contactPerson,
          whatsappNumber: dto.whatsappNumber,
          socialMediaLink: dto.socialMediaLink ?? dto.proofUrl ?? null,
          status: BusinessClaimStatus.PENDING,
          adminNotes,
        },
      });

      const notification = await tx.notification.create({
        data: {
          userId,
          title: 'Pengajuan Klaim Bisnis Diterima',
          message: `Pengajuan kepemilikan usaha "${resolvedBusinessName}" (${ticketCode}) berhasil dikirim dan sedang ditinjau oleh tim admin pNongki!.`,
          type: 'business_claim',
          isRead: false,
          targetUrl: '#profile',
        },
      });

      return { claim, notification };
    });

    const notifCreatedAt =
      result.notification.createdAt instanceof Date
        ? result.notification.createdAt
        : new Date(result.notification.createdAt);

    return {
      success: true,
      message:
        'Pengajuan klaim bisnis berhasil dikirim! Tim Admin pNongki! akan memverifikasi dalam 1x24 jam.',
      claimId: result.claim.id,
      ticketCode,
      notification: {
        id: result.notification.id,
        title: result.notification.title,
        message: result.notification.message,
        createdAt: notifCreatedAt.toISOString(),
      },
    };
  }

  async getBusinessClaims(userId: string): Promise<BusinessClaimItem[]> {
    const [claims, partnerPlaces] = await Promise.all([
      this.prisma.businessClaim.findMany({
        where: { userId },
        include: {
          place: {
            select: {
              id: true,
              name: true,
              city: true,
              address: true,
              coverImageUrl: true,
              category: true,
              categories: true,
              partnershipStatus: true,
              isPartner: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.place.findMany({
        where: {
          addedById: userId,
          partnershipStatus: { not: PartnershipStatus.NONE },
        },
        select: {
          id: true,
          name: true,
          city: true,
          address: true,
          coverImageUrl: true,
          category: true,
          categories: true,
          partnershipStatus: true,
          isPartner: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const mapped: BusinessClaimItem[] = claims.map((item) => {
      const place = item.place;
      let effectiveStatus = item.status.toLowerCase() as
        | 'pending'
        | 'approved'
        | 'rejected';

      if (place && place.partnershipStatus !== PartnershipStatus.NONE) {
        effectiveStatus = place.partnershipStatus.toLowerCase() as
          | 'pending'
          | 'approved'
          | 'rejected';
      } else if (place?.isPartner) {
        effectiveStatus = 'approved';
      }

      const ticketMatch = item.adminNotes?.match(/PTR-[A-Z0-9]+/);
      const createdAt =
        item.createdAt instanceof Date
          ? item.createdAt
          : new Date(item.createdAt);
      const updatedAt =
        item.updatedAt instanceof Date
          ? item.updatedAt
          : new Date(item.updatedAt);

      return {
        id: item.id,
        ticketCode:
          ticketMatch?.[0] ||
          `PTR-${item.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`,
        placeId: item.placeId,
        businessName: item.businessName || place?.name || 'Bisnis Anda',
        placeCover: place?.coverImageUrl ?? null,
        placeAddress: place?.address || place?.city || null,
        category: place?.category || 'Kafe',
        categories:
          Array.isArray(place?.categories) && place.categories.length > 0
            ? place.categories.map((c) => String(c).toLowerCase())
            : place?.category
              ? [String(place.category).toLowerCase()]
              : undefined,
        contactPerson: item.contactPerson,
        whatsappNumber: item.whatsappNumber,
        socialMediaLink: item.socialMediaLink ?? null,
        status: effectiveStatus,
        partnership_status: effectiveStatus,
        partnershipStatus: effectiveStatus,
        adminNotes: item.adminNotes ?? null,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
        isPartner: Boolean(place?.isPartner) && effectiveStatus === 'approved',
      };
    });

    const existingPlaceIds = new Set(
      mapped.map((m) => m.placeId).filter((pid): pid is string => Boolean(pid)),
    );

    for (const p of partnerPlaces) {
      if (existingPlaceIds.has(p.id)) continue;
      const effectiveStatus: 'pending' | 'approved' | 'rejected' =
        p.isPartner && p.partnershipStatus === PartnershipStatus.APPROVED
          ? 'approved'
          : p.partnershipStatus === PartnershipStatus.REJECTED
            ? 'rejected'
            : 'pending';

      const createdAt =
        p.createdAt instanceof Date ? p.createdAt : new Date(p.createdAt);
      const updatedAt =
        p.updatedAt instanceof Date ? p.updatedAt : new Date(p.updatedAt);

      mapped.push({
        id: `claim-place-${p.id}`,
        ticketCode: `PTR-${p.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`,
        placeId: p.id,
        businessName: p.name,
        placeCover: p.coverImageUrl ?? null,
        placeAddress: p.address || p.city || null,
        category: p.category,
        categories:
          Array.isArray(p.categories) && p.categories.length > 0
            ? p.categories.map((c) => String(c).toLowerCase())
            : [String(p.category).toLowerCase()],
        contactPerson: 'PIC Usaha',
        whatsappNumber: '',
        socialMediaLink: null,
        status: effectiveStatus,
        partnership_status: effectiveStatus,
        partnershipStatus: effectiveStatus,
        adminNotes: 'Pengajuan Kemitraan Tempat Baru',
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
        isPartner: Boolean(p.isPartner) && effectiveStatus === 'approved',
      });
    }

    const seenKeys = new Set<string>();
    const deduplicated: BusinessClaimItem[] = [];
    for (const item of mapped) {
      const key = item.placeId ? item.placeId : item.id;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        deduplicated.push(item);
      }
    }

    return deduplicated;
  }

  async deleteBusinessClaim(
    claimId: string,
    actor: AuthenticatedUser,
  ): Promise<{ success: boolean; roleReverted: boolean }> {
    const isAdmin =
      actor.role === UserRole.ADMIN || actor.role === UserRole.SUPER_ADMIN;

    const targetUserId = await this.prisma.$transaction(async (tx) => {
      let placeId: string | null = null;
      let ownerUserId = actor.sub;

      if (claimId.startsWith('claim-place-')) {
        const rawPlaceId = claimId.replace('claim-place-', '');
        if (!UUID_REGEX.test(rawPlaceId)) {
          throw new BadRequestException('ID klaim tidak valid.');
        }
        const place = await tx.place.findUnique({
          where: { id: rawPlaceId },
          select: { id: true, addedById: true, ownerId: true },
        });
        if (!place) {
          throw new NotFoundException('Klaim tempat tidak ditemukan.');
        }
        const isOwnerOrCreator =
          place.addedById === actor.sub || place.ownerId === actor.sub;
        if (!isOwnerOrCreator && !isAdmin) {
          throw new ForbiddenException(
            'Anda tidak memiliki izin untuk menghapus klaim ini.',
          );
        }
        placeId = place.id;
        ownerUserId = place.ownerId ?? place.addedById ?? actor.sub;
      } else {
        if (!UUID_REGEX.test(claimId)) {
          throw new BadRequestException('ID klaim tidak valid.');
        }
        const claim = await tx.businessClaim.findUnique({
          where: { id: claimId },
          select: { id: true, userId: true, placeId: true },
        });
        if (!claim) {
          throw new NotFoundException('Pengajuan klaim tidak ditemukan.');
        }
        if (claim.userId !== actor.sub && !isAdmin) {
          throw new ForbiddenException(
            'Anda tidak memiliki izin untuk menghapus klaim ini.',
          );
        }
        ownerUserId = claim.userId;
        placeId = claim.placeId;
        await tx.businessClaim.delete({ where: { id: claimId } });
      }

      if (placeId) {
        await tx.place.update({
          where: { id: placeId },
          data: {
            isPartner: false,
            partnershipStatus: PartnershipStatus.NONE,
            ownerId: null,
          },
        });
      }

      return ownerUserId;
    });

    const roleCheck = await this.verifyAndSyncOwnerRole(targetUserId);
    return { success: true, roleReverted: roleCheck.reverted };
  }

  async verifyAndSyncOwnerRole(
    userId: string,
  ): Promise<{ role: string; reverted: boolean }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!user) {
      return { role: 'mahasiswa', reverted: false };
    }

    if (user.role !== UserRole.OWNER) {
      return { role: user.role.toLowerCase(), reverted: false };
    }

    const [partnerPlaceCount, activeClaimCount] = await Promise.all([
      this.prisma.place.count({
        where: {
          OR: [{ addedById: userId }, { ownerId: userId }],
          partnershipStatus: {
            in: [PartnershipStatus.PENDING, PartnershipStatus.APPROVED],
          },
        },
      }),
      this.prisma.businessClaim.count({
        where: {
          userId,
          status: {
            in: [BusinessClaimStatus.PENDING, BusinessClaimStatus.APPROVED],
          },
        },
      }),
    ]);

    if (partnerPlaceCount === 0 && activeClaimCount === 0) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { role: UserRole.MAHASISWA },
      });
      return { role: 'mahasiswa', reverted: true };
    }

    return { role: 'owner', reverted: false };
  }

  async getAdminUsers() {
    const rows = await this.prisma.user.findMany({
      where: {
        role: { in: [UserRole.ADMIN, UserRole.SUPER_ADMIN] },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        campus: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      ...row,
      full_name: row.fullName,
      role: row.role.toLowerCase(),
      roleCode: row.role,
    }));
  }

  private mapManagedUser(row: {
    id: string;
    email: string;
    fullName: string;
    role: UserRole;
    campus: string;
    phoneNumber: string | null;
    isActive: boolean;
    xpPoints: number;
    pointsBalance: number;
    createdAt: Date;
  }) {
    const createdAtIso =
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : new Date(row.createdAt).toISOString();

    return {
      id: row.id,
      email: row.email,
      fullName: row.fullName,
      full_name: row.fullName,
      role: row.role.toLowerCase(),
      roleCode: row.role,
      campus: row.campus,
      phoneNumber: row.phoneNumber ?? null,
      isActive: row.isActive,
      xpPoints: row.xpPoints,
      pointsBalance: row.pointsBalance,
      createdAt: createdAtIso,
    };
  }

  async getAllUsersForAdmin(query: QueryAdminUsersDto) {
    const where: Prisma.UserWhereInput = {};
    if (query.role && query.role !== 'ALL') {
      where.role = query.role;
    }
    if (query.status === 'active') {
      where.isActive = true;
    } else if (query.status === 'suspended') {
      where.isActive = false;
    }
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { campus: { contains: q, mode: 'insensitive' } },
      ];
    }

    const userSelect = {
      id: true,
      email: true,
      fullName: true,
      role: true,
      campus: true,
      phoneNumber: true,
      isActive: true,
      xpPoints: true,
      pointsBalance: true,
      createdAt: true,
    } satisfies Prisma.UserSelect;

    const [rows, allSummaryRows] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: [{ createdAt: 'desc' }],
      }),
      this.prisma.user.findMany({
        select: { role: true, isActive: true },
      }),
    ]);

    const roleCounts: Record<string, number> = {
      MAHASISWA: 0,
      OWNER: 0,
      ADMIN: 0,
      SUPER_ADMIN: 0,
    };
    let activeCount = 0;
    let suspendedCount = 0;
    for (const item of allSummaryRows) {
      roleCounts[item.role] = (roleCounts[item.role] || 0) + 1;
      if (item.isActive) activeCount += 1;
      else suspendedCount += 1;
    }

    return {
      users: rows.map((row) => this.mapManagedUser(row)),
      summary: {
        total: allSummaryRows.length,
        activeCount,
        suspendedCount,
        roleCounts,
      },
    };
  }

  async updateUserRole(
    targetUserId: string,
    dto: UpdateUserRoleDto,
    actor: AuthenticatedUser,
  ) {
    if (!UUID_REGEX.test(targetUserId)) {
      throw new BadRequestException('ID pengguna harus berupa UUID valid.');
    }
    if (targetUserId === actor.sub) {
      throw new BadRequestException('Tidak dapat mengubah peran akun sendiri.');
    }
    if (dto.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        'Peran Super Admin tidak dapat ditetapkan melalui manajemen user.',
      );
    }

    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, email: true, fullName: true, role: true },
    });
    if (!target) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }
    if (target.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Peran akun Super Admin tidak dapat diubah.');
    }
    if (
      (dto.role === UserRole.ADMIN || target.role === UserRole.ADMIN) &&
      actor.role !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'Hanya Super Admin yang dapat mengelola peran akun Admin.',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.user.update({
        where: { id: targetUserId },
        data: { role: dto.role },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          campus: true,
          phoneNumber: true,
          isActive: true,
          xpPoints: true,
          pointsBalance: true,
          createdAt: true,
        },
      });

      if (target.role !== dto.role) {
        await tx.notification.create({
          data: {
            userId: targetUserId,
            title: 'Pembaruan Peran Akun',
            message: `Peran akun Anda di pNongki! diperbarui menjadi ${dto.role} oleh administrator.`,
            type: 'account_role',
            isRead: false,
            targetUrl: '#profile',
          },
        });
      }

      return saved;
    });

    return {
      success: true,
      user: this.mapManagedUser(updated),
    };
  }

  async updateUserStatus(
    targetUserId: string,
    dto: UpdateUserStatusDto,
    actor: AuthenticatedUser,
  ) {
    if (!UUID_REGEX.test(targetUserId)) {
      throw new BadRequestException('ID pengguna harus berupa UUID valid.');
    }
    if (targetUserId === actor.sub) {
      throw new BadRequestException(
        'Tidak dapat mengubah status aktif akun sendiri.',
      );
    }

    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true, isActive: true },
    });
    if (!target) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }
    if (target.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        'Status aktif akun Super Admin tidak dapat diubah.',
      );
    }
    if (
      target.role === UserRole.ADMIN &&
      actor.role !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'Hanya Super Admin yang dapat menangguhkan atau mengaktifkan akun Admin.',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.user.update({
        where: { id: targetUserId },
        data: {
          isActive: dto.isActive,
          // Invalidate refresh sessions immediately on account suspension.
          ...(dto.isActive ? {} : { refreshTokenHash: null }),
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          campus: true,
          phoneNumber: true,
          isActive: true,
          xpPoints: true,
          pointsBalance: true,
          createdAt: true,
        },
      });

      await tx.notification.create({
        data: {
          userId: targetUserId,
          title: dto.isActive
            ? 'Akun Diaktifkan Kembali'
            : 'Akun Ditangguhkan Sementara',
          message: dto.isActive
            ? 'Akun pNongki! Anda telah diaktifkan kembali oleh administrator.'
            : `Akun pNongki! Anda ditangguhkan oleh administrator.${dto.reason ? ` Alasan: ${dto.reason}` : ''}`,
          type: 'account_status',
          isRead: false,
          targetUrl: '#profile',
        },
      });

      return saved;
    });

    return {
      success: true,
      user: this.mapManagedUser(updated),
    };
  }

  async createAdminUser(dto: CreateAdminUserDto) {
    const cleanEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Email admin sudah terdaftar.');
    }

    const passwordHash = await hash(dto.password, 10);
    const created = await this.prisma.user.create({
      data: {
        email: cleanEmail,
        passwordHash,
        fullName: dto.name.trim(),
        role: UserRole.ADMIN,
        isActive: true,
        campus: 'Tim Operasional pNongki',
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        campus: true,
        isActive: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      user: {
        ...created,
        full_name: created.fullName,
        role: created.role.toLowerCase(),
        roleCode: created.role,
      },
    };
  }

  async deleteAdminUser(adminId: string, actorId: string) {
    if (!UUID_REGEX.test(adminId)) {
      throw new BadRequestException('ID admin harus berupa UUID valid.');
    }
    if (adminId === actorId) {
      throw new BadRequestException('Tidak dapat menghapus akun sendiri.');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true, role: true },
    });
    if (!target) {
      throw new NotFoundException('Akun admin tidak ditemukan.');
    }
    if (target.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Akun Super Admin tidak dapat dihapus.');
    }

    await this.prisma.user.delete({ where: { id: adminId } });
    return { success: true };
  }
}

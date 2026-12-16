import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostType, Prisma, UserRole } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import {
  GamificationService,
  XP_REWARDS,
} from '../gamification/gamification.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { QueryPostsDto } from './dto/query-posts.dto.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BADGE_CLASS_BY_NAME: Record<string, string> = {
  'Warga Baru': 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Penjelajah: 'bg-blue-100 text-blue-900 border-blue-300',
  'Hobi Nugas': 'bg-blue-100 text-blue-900 border-blue-300',
  'Sepuh Kopi': 'bg-amber-100 text-amber-900 border-amber-300',
  'Sultan Nongki': 'bg-purple-100 text-purple-900 border-purple-300',
  'Owner Kafe': 'bg-purple-100 text-purple-900 border-purple-300',
};

const USER_SELECT = {
  id: true,
  fullName: true,
  avatarUrl: true,
  role: true,
  campus: true,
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
} as const;

const PLACE_SELECT = {
  id: true,
  slug: true,
  name: true,
  category: true,
  address: true,
  city: true,
  coverImageUrl: true,
  rating: true,
} as const;

export interface BadgeDisplay {
  id: string;
  name: string;
  tierName: string;
  icon: string;
  color: string;
  badgeColor: string;
}

export interface CommentItem {
  id: string;
  postId: string;
  userId: string;
  author: string;
  avatar: string | null;
  badge: BadgeDisplay | null;
  text: string;
  message: string;
  time: string;
  parentId: string | null;
  replyToAuthor: string | null;
  createdAt: string;
  replies: CommentItem[];
}

export interface PostItem {
  id: string;
  userId: string;
  postType: 'thread' | 'hangout';
  postTypeEnum: PostType;
  author: {
    id: string;
    name: string;
    avatar: string | null;
    avatarBg: string;
    level: string;
    role: string;
    initials: string;
    campus: string;
    badge: BadgeDisplay | null;
    isMe: boolean;
  };
  timeAgo: string;
  cafeTag?: string;
  taggedPlace: {
    id: string;
    slug: string | null;
    name: string;
    category: string;
    address: string;
    city: string;
    rating: number;
    imageUrl: string | null;
    coverImageUrl: string | null;
  } | null;
  content: string;
  image?: string;
  imageUrl: string | null;
  likes: number;
  likesCount: number;
  liked: boolean;
  isLiked: boolean;
  commentsCount: number;
  comments: CommentItem[];
  isHangout: boolean;
  hangoutTime: string | null;
  hangoutTimeIso: string | null;
  slotCapacity: number | null;
  isClosed: boolean;
  contactUrl: string | null;
  hangoutDetails?: {
    slots: string;
    time: string;
    contactUrl: string | null;
  };
  createdAt: string;
}

export interface PaginatedPostsResponse {
  data: PostItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface CreatePostResponse extends PostItem {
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

export interface ToggleLikeResponse {
  postId: string;
  liked: boolean;
  isLiked: boolean;
  likes: number;
  likesCount: number;
}

export interface CreateCommentResponse extends CommentItem {
  commentsCount: number;
}

export interface DeletePostResponse {
  deleted: boolean;
  postId: string;
}

type RawBadge = {
  id: string;
  name: string;
  tierName: string;
  minXp: number;
  maxXp: number;
  icon: string;
  badgeColor: string;
};

type RawUser = {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  campus: string;
  badge: RawBadge | null;
};

type RawComment = {
  id: string;
  postId: string;
  userId: string;
  parentId: string | null;
  message: string;
  createdAt: Date;
  user: RawUser;
};

type RawPost = {
  id: string;
  userId: string;
  placeId: string | null;
  postType: PostType;
  content: string;
  imageUrl: string | null;
  likesCount: number;
  commentsCount: number;
  hangoutTime: Date | null;
  slotCapacity: number | null;
  isClosed: boolean;
  contactUrl: string | null;
  createdAt: Date;
  user: RawUser;
  place: {
    id: string;
    slug: string | null;
    name: string;
    category: string;
    address: string;
    city: string;
    coverImageUrl: string | null;
    rating: number;
  } | null;
  comments?: RawComment[];
  likes?: { userId: string }[];
};

function assertUuid(id: string, entityLabel: string): void {
  if (!UUID_REGEX.test(id)) {
    throw new NotFoundException(`${entityLabel} tidak ditemukan.`);
  }
}

function getInitials(name: string): string {
  const parts = String(name || 'PN')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'PN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatRelativeTimeId(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return 'Baru saja';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function mapRoleLabel(role: UserRole): string {
  switch (role) {
    case UserRole.OWNER:
      return 'Owner Kafe';
    case UserRole.ADMIN:
    case UserRole.SUPER_ADMIN:
      return 'Admin';
    default:
      return 'Mahasiswa';
  }
}

function mapBadgeDisplay(badge: RawBadge | null): BadgeDisplay | null {
  if (!badge) return null;
  return {
    id: badge.id,
    name: badge.name,
    tierName: badge.tierName,
    icon: badge.icon,
    color:
      BADGE_CLASS_BY_NAME[badge.name] ??
      'bg-amber-100 text-amber-900 border-amber-300',
    badgeColor: badge.badgeColor,
  };
}

function mapCommentRow(
  row: RawComment,
  replyToAuthor: string | null = null,
): CommentItem {
  return {
    id: row.id,
    postId: row.postId,
    userId: row.userId,
    author: row.user.fullName,
    avatar: row.user.avatarUrl,
    badge: mapBadgeDisplay(row.user.badge),
    text: row.message,
    message: row.message,
    time: formatRelativeTimeId(row.createdAt),
    parentId: row.parentId,
    replyToAuthor,
    createdAt: row.createdAt.toISOString(),
    replies: [],
  };
}

function buildCommentTree(rows: RawComment[]): CommentItem[] {
  const byId = new Map<string, CommentItem>();
  for (const row of rows) {
    byId.set(row.id, mapCommentRow(row));
  }

  const roots: CommentItem[] = [];
  for (const row of rows) {
    const node = byId.get(row.id);
    if (!node) continue;

    if (row.parentId && byId.has(row.parentId)) {
      const parent = byId.get(row.parentId)!;
      node.replyToAuthor = parent.author;
      parent.replies.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function mapPostItem(post: RawPost, viewerUserId?: string): PostItem {
  const isMe = Boolean(viewerUserId && post.userId === viewerUserId);
  const isLiked = Boolean(viewerUserId && post.likes && post.likes.length > 0);
  const isHangout = post.postType === PostType.HANGOUT;
  const formattedHangoutTime = post.hangoutTime
    ? post.hangoutTime.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : isHangout
      ? 'Jadwal menyusul'
      : null;

  return {
    id: post.id,
    userId: post.userId,
    postType: isHangout ? 'hangout' : 'thread',
    postTypeEnum: post.postType,
    author: {
      id: post.user.id,
      name: post.user.fullName,
      avatar: post.user.avatarUrl,
      avatarBg: isMe ? 'bg-primary-container' : 'bg-surface-container-high',
      level: post.user.badge?.name ?? 'Warga Baru',
      role: mapRoleLabel(post.user.role),
      initials: getInitials(post.user.fullName),
      campus: post.user.campus || 'Institut Teknologi Bandung',
      badge: mapBadgeDisplay(post.user.badge),
      isMe,
    },
    timeAgo: formatRelativeTimeId(post.createdAt),
    cafeTag: post.place?.name,
    taggedPlace: post.place
      ? {
          id: post.place.id,
          slug: post.place.slug,
          name: post.place.name,
          category: post.place.category,
          address: post.place.address,
          city: post.place.city,
          rating: post.place.rating,
          imageUrl: post.place.coverImageUrl,
          coverImageUrl: post.place.coverImageUrl,
        }
      : null,
    content: post.content,
    image: post.imageUrl ?? undefined,
    imageUrl: post.imageUrl ?? null,
    likes: post.likesCount,
    likesCount: post.likesCount,
    liked: isLiked,
    isLiked,
    commentsCount: post.commentsCount,
    comments: buildCommentTree(post.comments ?? []),
    isHangout,
    hangoutTime: formattedHangoutTime,
    hangoutTimeIso: post.hangoutTime ? post.hangoutTime.toISOString() : null,
    slotCapacity: post.slotCapacity,
    isClosed: post.isClosed,
    contactUrl: post.contactUrl,
    hangoutDetails: isHangout
      ? {
          slots: `${post.slotCapacity ?? 2} Orang Tersedia`,
          time: formattedHangoutTime ?? 'Jadwal menyusul',
          contactUrl: post.contactUrl,
        }
      : undefined,
    createdAt: post.createdAt.toISOString(),
  };
}

@Injectable()
export class FeedsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(GamificationService)
    private readonly gamificationService: GamificationService,
  ) {}

  async findAll(
    query: QueryPostsDto,
    viewerUserId?: string,
  ): Promise<PaginatedPostsResponse> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const where: Prisma.PostWhereInput = {};
    if (query.postType) {
      where.postType = query.postType;
    }
    if (query.search) {
      where.OR = [
        { content: { contains: query.search, mode: 'insensitive' } },
        { user: { fullName: { contains: query.search, mode: 'insensitive' } } },
        { place: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [total, posts] = await Promise.all([
      this.prisma.post.count({ where }),
      this.prisma.post.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: USER_SELECT },
          place: { select: PLACE_SELECT },
          comments: {
            orderBy: { createdAt: 'asc' },
            include: { user: { select: USER_SELECT } },
          },
          ...(viewerUserId
            ? {
                likes: {
                  where: { userId: viewerUserId },
                  select: { userId: true },
                },
              }
            : {}),
        },
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      data: posts.map((post) => mapPostItem(post as RawPost, viewerUserId)),
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async createPost(
    userId: string,
    dto: CreatePostDto,
  ): Promise<CreatePostResponse> {
    return this.prisma.$transaction(async (tx) => {
      if (dto.placeId) {
        const place = await tx.place.findUnique({
          where: { id: dto.placeId },
          select: { id: true },
        });
        if (!place) {
          throw new NotFoundException('Tempat yang disematkan tidak ditemukan.');
        }
      }

      const created = await tx.post.create({
        data: {
          userId,
          postType: dto.postType ?? PostType.THREAD,
          content: dto.content,
          imageUrl: dto.imageUrl ?? null,
          placeId: dto.placeId ?? null,
          hangoutTime: dto.hangoutTime ? new Date(dto.hangoutTime) : null,
          slotCapacity: dto.slotCapacity ?? null,
          contactUrl: dto.contactUrl ?? null,
        },
        include: {
          user: { select: USER_SELECT },
          place: { select: PLACE_SELECT },
        },
      });

      const gamificationTotals =
        await this.gamificationService.awardContribution(
          tx,
          userId,
          XP_REWARDS.POST,
          XP_REWARDS.POST,
        );

      let resolvedBadge: RawBadge | null = created.user.badge;
      if (
        gamificationTotals.badgeId &&
        resolvedBadge?.id !== gamificationTotals.badgeId
      ) {
        resolvedBadge = await tx.badge.findUnique({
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
        });
      }

      const mappedPost = mapPostItem(
        {
          ...(created as RawPost),
          user: {
            ...created.user,
            badge: resolvedBadge,
          },
          comments: [],
          likes: [],
        },
        userId,
      );

      return {
        ...mappedPost,
        gamification: {
          xpAwarded: XP_REWARDS.POST,
          pointsAwarded: XP_REWARDS.POST,
          xpPoints: gamificationTotals.xpPoints,
          pointsBalance: gamificationTotals.pointsBalance,
          badgeId: gamificationTotals.badgeId,
          badge: resolvedBadge,
        },
      };
    });
  }

  async toggleLike(
    postId: string,
    userId: string,
  ): Promise<ToggleLikeResponse> {
    assertUuid(postId, 'Postingan');

    return this.prisma.$transaction(async (tx) => {
      const post = await tx.post.findUnique({
        where: { id: postId },
        select: { id: true },
      });
      if (!post) {
        throw new NotFoundException('Postingan tidak ditemukan.');
      }

      const existing = await tx.postLike.findUnique({
        where: { postId_userId: { postId, userId } },
        select: { postId: true },
      });

      let liked = false;
      if (existing) {
        await tx.postLike.delete({
          where: { postId_userId: { postId, userId } },
        });
      } else {
        await tx.postLike.create({
          data: { postId, userId },
        });
        liked = true;
      }

      const likesCount = await tx.postLike.count({ where: { postId } });
      await tx.post.update({
        where: { id: postId },
        data: { likesCount },
      });

      return {
        postId,
        liked,
        isLiked: liked,
        likes: likesCount,
        likesCount,
      };
    });
  }

  async addComment(
    postId: string,
    userId: string,
    dto: CreateCommentDto,
  ): Promise<CreateCommentResponse> {
    assertUuid(postId, 'Postingan');

    return this.prisma.$transaction(async (tx) => {
      const post = await tx.post.findUnique({
        where: { id: postId },
        select: { id: true },
      });
      if (!post) {
        throw new NotFoundException('Postingan tidak ditemukan.');
      }

      let replyToAuthor: string | null = null;
      if (dto.parentId) {
        const parent = await tx.postComment.findUnique({
          where: { id: dto.parentId },
          select: {
            id: true,
            postId: true,
            user: { select: { fullName: true } },
          },
        });
        if (!parent || parent.postId !== postId) {
          throw new BadRequestException(
            'Komentar induk tidak ditemukan pada postingan ini.',
          );
        }
        replyToAuthor = parent.user.fullName;
      }

      const created = await tx.postComment.create({
        data: {
          postId,
          userId,
          parentId: dto.parentId ?? null,
          message: dto.message,
        },
        include: {
          user: { select: USER_SELECT },
        },
      });

      const commentsCount = await tx.postComment.count({ where: { postId } });
      await tx.post.update({
        where: { id: postId },
        data: { commentsCount },
      });

      return {
        ...mapCommentRow(created as RawComment, replyToAuthor),
        commentsCount,
      };
    });
  }

  async deletePost(
    postId: string,
    actor: AuthenticatedUser,
  ): Promise<DeletePostResponse> {
    assertUuid(postId, 'Postingan');

    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, userId: true },
    });
    if (!post) {
      throw new NotFoundException('Postingan tidak ditemukan.');
    }

    const isAdmin =
      actor.role === UserRole.ADMIN || actor.role === UserRole.SUPER_ADMIN;
    if (post.userId !== actor.sub && !isAdmin) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk menghapus postingan ini.',
      );
    }

    await this.prisma.post.delete({ where: { id: postId } });

    return {
      deleted: true,
      postId,
    };
  }
}

import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  PlaceCategory,
  PlaceStatus,
  PostType,
  UserRole,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { resolveJwtSecret } from '../src/auth/auth.types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface InMemoryBadge {
  id: string;
  name: string;
  tierName: string;
  minXp: number;
  maxXp: number;
  icon: string;
  badgeColor: string;
}

interface InMemoryUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  campus: string;
  xpPoints: number;
  pointsBalance: number;
  badgeId: string | null;
}

interface InMemoryPlace {
  id: string;
  slug: string;
  name: string;
  category: PlaceCategory;
  address: string;
  city: string;
  coverImageUrl: string | null;
  rating: number;
  status: PlaceStatus;
}

interface InMemoryPost {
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
  updatedAt: Date;
}

interface InMemoryPostLike {
  postId: string;
  userId: string;
  createdAt: Date;
}

interface InMemoryPostComment {
  id: string;
  postId: string;
  userId: string;
  parentId: string | null;
  message: string;
  createdAt: Date;
}

const BADGE_STARTER: InMemoryBadge = {
  id: '10000000-0000-4000-8000-000000000001',
  name: 'Warga Baru',
  tierName: 'Silver Member Card',
  minXp: 0,
  maxXp: 99,
  icon: 'eco',
  badgeColor: '#94A3B8',
};

const BADGE_EXPLORER: InMemoryBadge = {
  id: '10000000-0000-4000-8000-000000000002',
  name: 'Penjelajah',
  tierName: 'Gold Member Card',
  minXp: 100,
  maxXp: 299,
  icon: 'explore',
  badgeColor: '#56650F',
};

const PLACE_ONE: InMemoryPlace = {
  id: '20000000-0000-4000-8000-000000000001',
  slug: 'kopi-dago-test',
  name: 'Kopi Dago Test',
  category: PlaceCategory.NUGAS,
  address: 'Jl. Dago No. 10, Bandung',
  city: 'Bandung',
  coverImageUrl: 'https://cdn.pnongki.id/places/kopi-dago.webp',
  rating: 4.8,
  status: PlaceStatus.APPROVED,
};

function createStatefulFeedsPrisma() {
  const badges: InMemoryBadge[] = [BADGE_STARTER, BADGE_EXPLORER];
  const users: InMemoryUser[] = [
    {
      id: '30000000-0000-4000-8000-000000000001',
      email: 'author@pnongki.id',
      fullName: 'Reza Penulis',
      avatarUrl: null,
      role: UserRole.USER,
      campus: 'Institut Teknologi Bandung',
      xpPoints: 95,
      pointsBalance: 30,
      badgeId: BADGE_STARTER.id,
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      email: 'friend@pnongki.id',
      fullName: 'Siti Komunitas',
      avatarUrl: null,
      role: UserRole.USER,
      campus: 'Universitas Padjadjaran',
      xpPoints: 20,
      pointsBalance: 20,
      badgeId: BADGE_STARTER.id,
    },
    {
      id: '30000000-0000-4000-8000-000000000003',
      email: 'admin@pnongki.id',
      fullName: 'Admin Feeds',
      avatarUrl: null,
      role: UserRole.ADMIN,
      campus: 'ITB',
      xpPoints: 200,
      pointsBalance: 0,
      badgeId: BADGE_EXPLORER.id,
    },
    {
      id: '30000000-0000-4000-8000-000000000004',
      email: 'superadmin@pnongki.id',
      fullName: 'Super Admin',
      avatarUrl: null,
      role: UserRole.SUPER_ADMIN,
      campus: 'ITB',
      xpPoints: 500,
      pointsBalance: 0,
      badgeId: BADGE_EXPLORER.id,
    },
  ];
  const places: InMemoryPlace[] = [PLACE_ONE];
  const posts: InMemoryPost[] = [];
  const postLikes: InMemoryPostLike[] = [];
  const postComments: InMemoryPostComment[] = [];

  const attachUser = (userId: string) => {
    const user = users.find((u) => u.id === userId)!;
    const badge = badges.find((b) => b.id === user.badgeId) ?? null;
    return {
      ...user,
      badge,
    };
  };

  const attachPostRelations = (post: InMemoryPost, include?: any) => {
    const base: any = { ...post };
    if (include?.user) {
      base.user = attachUser(post.userId);
    }
    if (include?.place) {
      base.place = post.placeId
        ? (places.find((pl) => pl.id === post.placeId) ?? null)
        : null;
    }
    if (include?.comments) {
      base.comments = postComments
        .filter((c) => c.postId === post.id)
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map((c) => ({
          ...c,
          user: attachUser(c.userId),
        }));
    }
    if (include?.likes?.where?.userId) {
      base.likes = postLikes
        .filter(
          (l) => l.postId === post.id && l.userId === include.likes.where.userId,
        )
        .map((l) => ({ userId: l.userId }));
    }
    return base;
  };

  const matchesPostWhere = (post: InMemoryPost, where?: any): boolean => {
    if (!where) return true;
    if (where.postType && post.postType !== where.postType) return false;
    if (Array.isArray(where.OR)) {
      const matched = where.OR.some((cond: any) => {
        if (cond.content?.contains) {
          return post.content
            .toLowerCase()
            .includes(String(cond.content.contains).toLowerCase());
        }
        if (cond.user?.fullName?.contains) {
          const author = users.find((u) => u.id === post.userId);
          return Boolean(
            author?.fullName
              .toLowerCase()
              .includes(String(cond.user.fullName.contains).toLowerCase()),
          );
        }
        if (cond.place?.name?.contains) {
          const place = post.placeId
            ? places.find((pl) => pl.id === post.placeId)
            : null;
          return Boolean(
            place?.name
              .toLowerCase()
              .includes(String(cond.place.name.contains).toLowerCase()),
          );
        }
        return false;
      });
      if (!matched) return false;
    }
    return true;
  };

  const client: any = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    badge: {
      findFirst: vi.fn(async ({ where, orderBy }: any) => {
        let filtered = badges.slice();
        if (where?.minXp?.lte !== undefined) {
          filtered = filtered.filter((b) => b.minXp <= where.minXp.lte);
        }
        if (orderBy?.minXp === 'desc') {
          filtered.sort((a, b) => b.minXp - a.minXp);
        }
        return filtered[0] ? { ...filtered[0] } : null;
      }),
      findUnique: vi.fn(async ({ where }: any) => {
        const found = badges.find((b) => b.id === where.id);
        return found ? { ...found } : null;
      }),
    },
    user: {
      findUnique: vi.fn(async ({ where }: any) => {
        const found = users.find((u) => u.id === where.id);
        return found ? { ...found } : null;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error('User not found');
        const current = users[idx];
        const next: InMemoryUser = { ...current };
        if (data.xpPoints?.increment !== undefined) {
          next.xpPoints += data.xpPoints.increment;
        }
        if (data.pointsBalance?.increment !== undefined) {
          next.pointsBalance += data.pointsBalance.increment;
        }
        if (data.badgeId !== undefined) {
          next.badgeId = data.badgeId;
        }
        users[idx] = next;
        return { ...next };
      }),
    },
    place: {
      findUnique: vi.fn(async ({ where }: any) => {
        const found = places.find((pl) => pl.id === where.id);
        return found ? { ...found } : null;
      }),
    },
    post: {
      count: vi.fn(async ({ where }: any = {}) => {
        return posts.filter((p) => matchesPostWhere(p, where)).length;
      }),
      findMany: vi.fn(async ({ where, skip = 0, take = 10, include }: any = {}) => {
        const filtered = posts
          .filter((p) => matchesPostWhere(p, where))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(skip, skip + take);
        return filtered.map((p) => attachPostRelations(p, include));
      }),
      findUnique: vi.fn(async ({ where, include }: any) => {
        const found = posts.find((p) => p.id === where.id);
        if (!found) return null;
        return attachPostRelations(found, include);
      }),
      create: vi.fn(async ({ data, include }: any) => {
        const now = new Date(Date.now() + posts.length * 1000);
        const created: InMemoryPost = {
          id: randomUUID(),
          userId: data.userId,
          placeId: data.placeId ?? null,
          postType: data.postType ?? PostType.THREAD,
          content: data.content,
          imageUrl: data.imageUrl ?? null,
          likesCount: 0,
          commentsCount: 0,
          hangoutTime: data.hangoutTime ?? null,
          slotCapacity: data.slotCapacity ?? null,
          isClosed: Boolean(data.isClosed),
          contactUrl: data.contactUrl ?? null,
          createdAt: now,
          updatedAt: now,
        };
        posts.push(created);
        return attachPostRelations(created, include);
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = posts.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error('Post not found');
        posts[idx] = {
          ...posts[idx],
          ...data,
          updatedAt: new Date(),
        };
        return { ...posts[idx] };
      }),
      delete: vi.fn(async ({ where }: any) => {
        const idx = posts.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error('Post not found');
        const [removed] = posts.splice(idx, 1);
        for (let i = postLikes.length - 1; i >= 0; i -= 1) {
          if (postLikes[i].postId === removed.id) {
            postLikes.splice(i, 1);
          }
        }
        for (let i = postComments.length - 1; i >= 0; i -= 1) {
          if (postComments[i].postId === removed.id) {
            postComments.splice(i, 1);
          }
        }
        return removed;
      }),
    },
    postLike: {
      findUnique: vi.fn(async ({ where }: any) => {
        const found = postLikes.find(
          (l) =>
            l.postId === where.postId_userId.postId &&
            l.userId === where.postId_userId.userId,
        );
        return found ? { ...found } : null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const exists = postLikes.some(
          (l) => l.postId === data.postId && l.userId === data.userId,
        );
        if (exists) {
          throw new Error('Unique constraint failed');
        }
        const created: InMemoryPostLike = {
          postId: data.postId,
          userId: data.userId,
          createdAt: new Date(),
        };
        postLikes.push(created);
        return { ...created };
      }),
      delete: vi.fn(async ({ where }: any) => {
        const idx = postLikes.findIndex(
          (l) =>
            l.postId === where.postId_userId.postId &&
            l.userId === where.postId_userId.userId,
        );
        if (idx === -1) throw new Error('Like not found');
        const [removed] = postLikes.splice(idx, 1);
        return removed;
      }),
      count: vi.fn(async ({ where }: any) => {
        return postLikes.filter((l) => l.postId === where.postId).length;
      }),
    },
    postComment: {
      findUnique: vi.fn(async ({ where, select }: any) => {
        const found = postComments.find((c) => c.id === where.id);
        if (!found) return null;
        if (select?.user) {
          return {
            ...found,
            user: attachUser(found.userId),
          };
        }
        return { ...found };
      }),
      create: vi.fn(async ({ data, include }: any) => {
        const created: InMemoryPostComment = {
          id: randomUUID(),
          postId: data.postId,
          userId: data.userId,
          parentId: data.parentId ?? null,
          message: data.message,
          createdAt: new Date(Date.now() + postComments.length * 500),
        };
        postComments.push(created);
        if (include?.user) {
          return {
            ...created,
            user: attachUser(created.userId),
          };
        }
        return { ...created };
      }),
      count: vi.fn(async ({ where }: any) => {
        return postComments.filter((c) => c.postId === where.postId).length;
      }),
    },
  };

  client.$transaction = vi.fn(async (callback: (tx: any) => Promise<any>) => {
    return callback(client);
  });

  return { client, users, posts, postLikes, postComments };
}

describe('Feeds Komunitas HTTP E2E', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let configService: ConfigService;
  let state: ReturnType<typeof createStatefulFeedsPrisma>;

  function signAccessToken(user: InMemoryUser): string {
    return jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: 'access',
      },
      {
        secret: resolveJwtSecret(configService, 'JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      },
    );
  }

  beforeEach(async () => {
    state = createStatefulFeedsPrisma();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(state.client)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    jwtService = moduleFixture.get(JwtService);
    configService = moduleFixture.get(ConfigService);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /api/posts & GET /api/posts (Paginasi, Filter, Sanitasi & +10 XP)', () => {
    it('returns 401 when unauthenticated, 400 on Base64 imageUrl / HTML-only content / spoofed userId', async () => {
      await request(app.getHttpServer())
        .post('/api/posts')
        .send({ content: 'Tanpa token' })
        .expect(401);

      const authorToken = signAccessToken(state.users[0]);

      const base64Res = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          content: 'Coba kirim base64',
          imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
        })
        .expect(400);
      expect(JSON.stringify(base64Res.body.message)).toContain('Tautan gambar tidak valid');
      expect(JSON.stringify(base64Res.body.message)).not.toContain('Base64');

      await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({ content: '<script>alert(1)</script>' })
        .expect(400);

      await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          content: 'Coba spoof userId',
          userId: state.users[1].id,
        })
        .expect(400);
    });

    it('creates sanitized post with R2 URL, awards +10 XP/+10 points & upgrades Badge, and paginates/filters GET /api/posts', async () => {
      const author = state.users[0];
      const friend = state.users[1];
      const authorToken = signAccessToken(author);
      const friendToken = signAccessToken(friend);

      const createThreadRes = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          content: '<p>Colokan di <b>Kopi Dago</b> aman dan kencang!</p>',
          postType: 'THREAD',
          placeId: PLACE_ONE.id,
          imageUrl: 'https://cdn.pnongki.id/feeds/2026-12/thread-photo.webp',
        })
        .expect(201);

      expect(createThreadRes.body.content).toBe(
        'Colokan di Kopi Dago aman dan kencang!',
      );
      expect(createThreadRes.body.imageUrl).toBe(
        'https://cdn.pnongki.id/feeds/2026-12/thread-photo.webp',
      );
      expect(createThreadRes.body.taggedPlace.id).toBe(PLACE_ONE.id);
      expect(createThreadRes.body.postType).toBe('thread');
      expect(createThreadRes.body.author.badge.name).toBe('Penjelajah');
      expect(createThreadRes.body.gamification).toMatchObject({
        xpAwarded: 10,
        pointsAwarded: 10,
        xpPoints: 105,
        pointsBalance: 40,
        badgeId: BADGE_EXPLORER.id,
      });
      expect(state.users[0].xpPoints).toBe(105);
      expect(state.users[0].pointsBalance).toBe(40);
      expect(state.users[0].badgeId).toBe(BADGE_EXPLORER.id);

      await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${friendToken}`)
        .send({
          content: 'Yuk nugas bareng di Dago malam ini!',
          postType: 'HANGOUT',
          slotCapacity: 3,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          content: 'Diskusi spot tenang untuk skripsi',
          postType: 'THREAD',
        })
        .expect(201);

      await request(app.getHttpServer())
        .get('/api/posts?postType=INVALID')
        .expect(400);

      const page1Res = await request(app.getHttpServer())
        .get('/api/posts?page=1&limit=2')
        .set('Authorization', `Bearer ${authorToken}`)
        .expect(200);

      expect(page1Res.body.data).toHaveLength(2);
      expect(page1Res.body.meta).toMatchObject({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
        hasNextPage: true,
        hasPrevPage: false,
      });
      expect(page1Res.body.data[0].author.isMe).toBe(true);
      expect(page1Res.body.data[1].author.isMe).toBe(false);

      const page2Res = await request(app.getHttpServer())
        .get('/api/posts?page=2&limit=2')
        .expect(200);

      expect(page2Res.body.data).toHaveLength(1);
      expect(page2Res.body.meta).toMatchObject({
        page: 2,
        limit: 2,
        total: 3,
        totalPages: 2,
        hasNextPage: false,
        hasPrevPage: true,
      });

      const hangoutRes = await request(app.getHttpServer())
        .get('/api/posts?postType=HANGOUT')
        .expect(200);
      expect(hangoutRes.body.data).toHaveLength(1);
      expect(hangoutRes.body.data[0].postType).toBe('hangout');
      expect(hangoutRes.body.data[0].isHangout).toBe(true);

      const threadRes = await request(app.getHttpServer())
        .get('/api/posts?postType=THREAD')
        .expect(200);
      expect(threadRes.body.data).toHaveLength(2);
    });
  });

  describe('POST /api/posts/:id/like & POST /api/posts/:id/comments', () => {
    it('handles toggle like idempotently across users and maintains nested comment tree and counts', async () => {
      const authorToken = signAccessToken(state.users[0]);
      const friendToken = signAccessToken(state.users[1]);

      const created = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({ content: 'Review suasana pagi hari' })
        .expect(201);
      const postId = created.body.id;

      await request(app.getHttpServer())
        .post(`/api/posts/${postId}/like`)
        .expect(401);

      await request(app.getHttpServer())
        .post(`/api/posts/${randomUUID()}/like`)
        .set('Authorization', `Bearer ${authorToken}`)
        .expect(404);

      const like1 = await request(app.getHttpServer())
        .post(`/api/posts/${postId}/like`)
        .set('Authorization', `Bearer ${authorToken}`)
        .expect(201);
      expect(like1.body).toMatchObject({
        liked: true,
        isLiked: true,
        likesCount: 1,
      });

      const like2 = await request(app.getHttpServer())
        .post(`/api/posts/${postId}/like`)
        .set('Authorization', `Bearer ${friendToken}`)
        .expect(201);
      expect(like2.body).toMatchObject({
        liked: true,
        isLiked: true,
        likesCount: 2,
      });

      const unlike1 = await request(app.getHttpServer())
        .post(`/api/posts/${postId}/like`)
        .set('Authorization', `Bearer ${authorToken}`)
        .expect(201);
      expect(unlike1.body).toMatchObject({
        liked: false,
        isLiked: false,
        likesCount: 1,
      });

      await request(app.getHttpServer())
        .post(`/api/posts/${postId}/comments`)
        .send({ message: 'Tanpa token' })
        .expect(401);

      await request(app.getHttpServer())
        .post(`/api/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          message: 'Parent palsu',
          parentId: randomUUID(),
        })
        .expect(400);

      const commentRes = await request(app.getHttpServer())
        .post(`/api/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${friendToken}`)
        .send({ message: '<b>Kopi susunya</b> mantap!' })
        .expect(201);

      expect(commentRes.body.message).toBe('Kopi susunya mantap!');
      expect(commentRes.body.commentsCount).toBe(1);

      const replyRes = await request(app.getHttpServer())
        .post(`/api/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          message: 'Bener banget kak!',
          parentId: commentRes.body.id,
        })
        .expect(201);

      expect(replyRes.body.parentId).toBe(commentRes.body.id);
      expect(replyRes.body.replyToAuthor).toBe(state.users[1].fullName);
      expect(replyRes.body.commentsCount).toBe(2);

      const feedRes = await request(app.getHttpServer())
        .get('/api/posts')
        .set('Authorization', `Bearer ${friendToken}`)
        .expect(200);

      const post = feedRes.body.data[0];
      expect(post.isLiked).toBe(true);
      expect(post.likesCount).toBe(1);
      expect(post.commentsCount).toBe(2);
      expect(post.comments).toHaveLength(1);
      expect(post.comments[0].replies).toHaveLength(1);
      expect(post.comments[0].replies[0].replyToAuthor).toBe(
        state.users[1].fullName,
      );
    });
  });

  describe('DELETE /api/posts/:id & Swagger Documentation', () => {
    it('enforces author/admin RBAC on post deletion and cascades post comments and likes', async () => {
      const authorToken = signAccessToken(state.users[0]);
      const otherToken = signAccessToken(state.users[1]);
      const adminToken = signAccessToken(state.users[2]);
      const superAdminToken = signAccessToken(state.users[3]);

      const post1 = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({ content: 'Post akan dihapus penulis' })
        .expect(201);
      const post1Id = post1.body.id;

      await request(app.getHttpServer())
        .post(`/api/posts/${post1Id}/like`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(201);
      await request(app.getHttpServer())
        .post(`/api/posts/${post1Id}/comments`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ message: 'Ikut komen' })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/api/posts/${post1Id}`)
        .expect(401);

      await request(app.getHttpServer())
        .delete(`/api/posts/${post1Id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);

      const authorDelete = await request(app.getHttpServer())
        .delete(`/api/posts/${post1Id}`)
        .set('Authorization', `Bearer ${authorToken}`)
        .expect(200);
      expect(authorDelete.body).toEqual({ deleted: true, postId: post1Id });
      expect(state.postLikes).toHaveLength(0);
      expect(state.postComments).toHaveLength(0);

      await request(app.getHttpServer())
        .delete(`/api/posts/${post1Id}`)
        .set('Authorization', `Bearer ${authorToken}`)
        .expect(404);

      const post2 = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({ content: 'Post dimoderasi admin' })
        .expect(201);
      await request(app.getHttpServer())
        .delete(`/api/posts/${post2.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const post3 = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({ content: 'Post dimoderasi super admin' })
        .expect(201);
      await request(app.getHttpServer())
        .delete(`/api/posts/${post3.body.id}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);
    });

    it('exposes Swagger OpenAPI docs for /api/posts endpoints', async () => {
      const docsRes = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);

      expect(docsRes.body.paths['/api/posts']?.get).toBeDefined();
      expect(docsRes.body.paths['/api/posts']?.post?.security).toEqual([
        { bearer: [] },
      ]);
      expect(docsRes.body.paths['/api/posts/{id}/like']?.post?.security).toEqual([
        { bearer: [] },
      ]);
      expect(
        docsRes.body.paths['/api/posts/{id}/comments']?.post?.security,
      ).toEqual([{ bearer: [] }]);
      expect(docsRes.body.paths['/api/posts/{id}']?.delete?.security).toEqual([
        { bearer: [] },
      ]);
    });
  });
});

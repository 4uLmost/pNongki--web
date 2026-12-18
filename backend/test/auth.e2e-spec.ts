import 'reflect-metadata';
import {
  Controller,
  Get,
  INestApplication,
  UseGuards,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { AuthenticatedUser } from '../src/auth/auth.types.js';
import { CurrentUser } from '../src/auth/decorators/current-user.decorator.js';
import { Roles } from '../src/auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/auth/guards/roles.guard.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  refreshTokenHash: string | null;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl: string | null;
  phoneNumber: string | null;
  campus: string | null;
  xpPoints: number;
  pointsBalance: number;
  badgeId: string | null;
  createdAt: Date;
}

@Controller('test-rbac')
class RbacProbeController {
  @Get('protected')
  @UseGuards(JwtAuthGuard)
  getProtected(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }

  @Get('owner-only')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  getOwnerOnly(@CurrentUser() user: AuthenticatedUser) {
    return { scope: 'owner', userId: user.sub, role: user.role };
  }

  @Get('admin-area')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getAdminArea(@CurrentUser() user: AuthenticatedUser) {
    return { scope: 'admin', userId: user.sub, role: user.role };
  }

  @Get('super-admin-only')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  getSuperAdminOnly(@CurrentUser() user: AuthenticatedUser) {
    return { scope: 'super_admin', userId: user.sub, role: user.role };
  }
}

function createInMemoryPrisma(initialUsers: StoredUser[]) {
  const starterBadge = {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Warga Baru',
    tierName: 'Silver Member Card',
    minXp: 0,
    maxXp: 149,
    icon: 'eco',
    badgeColor: '#94A3B8',
  };

  const users = new Map<string, StoredUser>(
    initialUsers.map((user) => [user.id, { ...user }]),
  );

  const attachBadge = (user: StoredUser, include?: { badge?: unknown }) => {
    if (!include?.badge) return { ...user };
    return {
      ...user,
      badge: user.badgeId === starterBadge.id ? starterBadge : null,
    };
  };

  return {
    users,
    prisma: {
      $connect: vi.fn(),
      $disconnect: vi.fn(),
      badge: {
        findFirst: vi.fn().mockImplementation(async () => starterBadge),
      },
      user: {
        findUnique: vi
          .fn()
          .mockImplementation(async ({ where, include, select }) => {
            let found: StoredUser | undefined;
            if (where.email) {
              found = Array.from(users.values()).find(
                (item) => item.email === where.email,
              );
            } else if (where.id) {
              found = users.get(where.id);
            }
            if (!found) return null;
            if (select?.id) return { id: found.id };
            return attachBadge(found, include);
          }),
        create: vi.fn().mockImplementation(async ({ data, include }) => {
          const created: StoredUser = {
            id: randomUUID(),
            email: data.email,
            passwordHash: data.passwordHash,
            refreshTokenHash: null,
            fullName: data.fullName,
            role: data.role ?? UserRole.USER,
            isActive: data.isActive ?? true,
            avatarUrl: null,
            phoneNumber: data.phoneNumber ?? null,
            campus: data.campus ?? null,
            xpPoints: 0,
            pointsBalance: 0,
            badgeId: data.badgeId ?? null,
            createdAt: new Date(),
          };
          users.set(created.id, created);
          return attachBadge(created, include);
        }),
        update: vi.fn().mockImplementation(async ({ where, data }) => {
          const existing = users.get(where.id);
          if (!existing) {
            throw new Error(`User ${where.id} not found`);
          }
          const updated: StoredUser = {
            ...existing,
            ...data,
          };
          users.set(where.id, updated);
          return { ...updated };
        }),
      },
    },
  };
}

describe('Auth & RBAC HTTP Boundary (e2e)', () => {
  let app: INestApplication<App>;
  let store: ReturnType<typeof createInMemoryPrisma>;

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.JWT_ACCESS_SECRET = 'e2e-test-access-secret-minimum-32-chars';
    process.env.JWT_REFRESH_SECRET = 'e2e-test-refresh-secret-minimum-32-chars';

    const passwordHash = await hash('Password123!', 10);
    store = createInMemoryPrisma([
      {
        id: '30000000-0000-0000-0000-000000000001',
        email: 'superadmin@admin.pnongki',
        passwordHash,
        refreshTokenHash: null,
        fullName: 'Super Admin Uji',
        role: UserRole.SUPER_ADMIN,
        isActive: true,
        avatarUrl: null,
        phoneNumber: null,
        campus: 'pNongki Core Team',
        xpPoints: 1200,
        pointsBalance: 1000,
        badgeId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date(),
      },
      {
        id: '30000000-0000-0000-0000-000000000002',
        email: 'admin@admin.pnongki',
        passwordHash,
        refreshTokenHash: null,
        fullName: 'Admin Uji',
        role: UserRole.ADMIN,
        isActive: true,
        avatarUrl: null,
        phoneNumber: null,
        campus: 'pNongki Moderation',
        xpPoints: 600,
        pointsBalance: 500,
        badgeId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date(),
      },
      {
        id: '30000000-0000-0000-0000-000000000003',
        email: 'owner@pnongki.id',
        passwordHash,
        refreshTokenHash: null,
        fullName: 'Owner Uji',
        role: UserRole.OWNER,
        isActive: true,
        avatarUrl: null,
        phoneNumber: null,
        campus: 'Mitra Resmi Bandung',
        xpPoints: 300,
        pointsBalance: 200,
        badgeId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date(),
      },
      {
        id: '30000000-0000-0000-0000-000000000099',
        email: 'suspended@gmail.com',
        passwordHash,
        refreshTokenHash: null,
        fullName: 'Akun Nonaktif',
        role: UserRole.USER,
        isActive: false,
        avatarUrl: null,
        phoneNumber: null,
        campus: 'ITB',
        xpPoints: 0,
        pointsBalance: 0,
        badgeId: null,
        createdAt: new Date(),
      },
    ]);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [RbacProbeController],
    })
      .overrideProvider(PrismaService)
      .useValue(store.prisma)
      .compile();

    app = moduleFixture.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('registers a USER with @gmail.com and bcrypt hash, rejects non-gmail/duplicate/invalid inputs', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'Baru.User@Gmail.com',
        password: 'Password123!',
        fullName: '<b>Budi</b> Santoso',
      })
      .expect(201);

    expect(res.body.accessToken).toBeTypeOf('string');
    expect(res.body.refreshToken).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({
      email: 'baru.user@gmail.com',
      fullName: 'Budi Santoso',
      role: 'USER',
      campus: null,
      phoneNumber: null,
      isActive: true,
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.refreshTokenHash).toBeUndefined();

    const stored = store.users.get(res.body.user.id);
    expect(stored).toBeDefined();
    expect(stored!.passwordHash).not.toBe('Password123!');
    expect(await compare('Password123!', stored!.passwordHash)).toBe(true);
    expect(stored!.refreshTokenHash).toBeTruthy();

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'baru.user@gmail.com',
        password: 'Password123!',
        fullName: 'Duplikat',
      })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'non.gmail@kampus.ac.id',
        password: 'Password123!',
        fullName: 'Non Gmail',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'ilegal@admin.pnongki',
        password: 'Password123!',
        fullName: 'Ilegal Admin',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'invalid-email',
        password: 'short',
        fullName: '',
      })
      .expect(400);
  });

  it('handles login, active session /me, refresh token rotation, and logout revocation', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'baru.user@gmail.com',
        password: 'WrongPassword!',
      })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'suspended@gmail.com',
        password: 'Password123!',
      })
      .expect(403);

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'baru.user@gmail.com',
        password: 'Password123!',
      })
      .expect(200);

    const { accessToken, refreshToken, user } = loginRes.body;
    expect(accessToken).toBeTypeOf('string');
    expect(refreshToken).toBeTypeOf('string');

    const meRes = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(meRes.body).toMatchObject({
      id: user.id,
      email: 'baru.user@gmail.com',
      role: 'USER',
    });

    // Reject missing/malformed token and reject refresh token presented as access token
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${refreshToken}`)
      .expect(401);

    // Reject access token sent to /auth/refresh
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: accessToken })
      .expect(401);

    const refreshRes = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken })
      .expect(200);

    const rotatedRefreshToken = refreshRes.body.refreshToken;
    expect(rotatedRefreshToken).not.toBe(refreshToken);

    // Old refresh token is invalidated after rotation
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken })
      .expect(401);

    // Logout clears refreshTokenHash
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${refreshRes.body.accessToken}`)
      .expect(200);

    expect(store.users.get(user.id)?.refreshTokenHash).toBeNull();

    // Revoked refresh token cannot refresh session again
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: rotatedRefreshToken })
      .expect(401);
  });

  it('enforces 401/403 RBAC across USER, OWNER, ADMIN, and SUPER_ADMIN roles', async () => {
    await request(app.getHttpServer())
      .get('/api/test-rbac/protected')
      .expect(401);

    const loginAs = async (email: string) => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email, password: 'Password123!' })
        .expect(200);
      return res.body.accessToken as string;
    };

    const [userToken, ownerToken, adminToken, superAdminToken] =
      await Promise.all([
        loginAs('baru.user@gmail.com'),
        loginAs('owner@pnongki.id'),
        loginAs('admin@admin.pnongki'),
        loginAs('superadmin@admin.pnongki'),
      ]);

    const protectedRes = await request(app.getHttpServer())
      .get('/api/test-rbac/protected')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(protectedRes.body.user).toMatchObject({
      email: 'baru.user@gmail.com',
      role: 'USER',
    });

    // USER denied from owner, admin, super_admin
    await request(app.getHttpServer())
      .get('/api/test-rbac/owner-only')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/test-rbac/admin-area')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    // OWNER allowed on owner-only, denied on admin-area
    await request(app.getHttpServer())
      .get('/api/test-rbac/owner-only')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/test-rbac/admin-area')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(403);

    // ADMIN allowed on admin-area, denied on super-admin-only and owner-only
    await request(app.getHttpServer())
      .get('/api/test-rbac/admin-area')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/test-rbac/super-admin-only')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/test-rbac/owner-only')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);

    // SUPER_ADMIN allowed on admin-area and super-admin-only
    await request(app.getHttpServer())
      .get('/api/test-rbac/admin-area')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/test-rbac/super-admin-only')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);
  });
});

import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  BusinessClaimStatus,
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
  UserRole,
} from '@prisma/client';
import { hash } from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { resolveJwtSecret } from '../src/auth/auth.types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

function createStatefulAdminPortalPrisma(defaultPasswordHash: string) {
  const superAdminId = '90000000-0000-0000-0000-000000000001';
  const adminId = '90000000-0000-0000-0000-000000000002';
  const ownerId = '90000000-0000-0000-0000-000000000003';
  const mahasiswaId = '90000000-0000-0000-0000-000000000004';
  const applicantId = '90000000-0000-0000-0000-000000000005';

  const pendingPlaceId = '91000000-0000-0000-0000-000000000001';
  const partnerClaimPlaceId = '91000000-0000-0000-0000-000000000002';
  const adminOwnedPlaceId = '91000000-0000-0000-0000-000000000003';

  const now = new Date();
  const users: Array<Record<string, any>> = [
    {
      id: superAdminId,
      email: 'superadmin@admin.pnongki',
      passwordHash: defaultPasswordHash,
      refreshTokenHash: null,
      fullName: 'Super Admin Utama',
      role: UserRole.SUPER_ADMIN,
      isActive: true,
      avatarUrl: null,
      phoneNumber: '081100000001',
      campus: 'pNongki Core Team',
      xpPoints: 1200,
      pointsBalance: 1000,
      badgeId: null,
      badge: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: adminId,
      email: 'admin@admin.pnongki',
      passwordHash: defaultPasswordHash,
      refreshTokenHash: 'stale-hash-token',
      fullName: 'Admin Kurator Bandung',
      role: UserRole.ADMIN,
      isActive: true,
      avatarUrl: null,
      phoneNumber: '081100000002',
      campus: 'pNongki Moderation Team',
      xpPoints: 600,
      pointsBalance: 500,
      badgeId: null,
      badge: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: ownerId,
      email: 'owner@pnongki.id',
      passwordHash: defaultPasswordHash,
      refreshTokenHash: null,
      fullName: 'Owner Koffie Dago',
      role: UserRole.OWNER,
      isActive: true,
      avatarUrl: null,
      phoneNumber: '081200000003',
      campus: 'Mitra Resmi Bandung',
      xpPoints: 300,
      pointsBalance: 200,
      badgeId: null,
      badge: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: mahasiswaId,
      email: 'mahasiswa@pnongki.id',
      passwordHash: defaultPasswordHash,
      refreshTokenHash: 'active-refresh-hash',
      fullName: 'Sinta Mahasiswa',
      role: UserRole.MAHASISWA,
      isActive: true,
      avatarUrl: null,
      phoneNumber: '081300000004',
      campus: 'Institut Teknologi Bandung',
      xpPoints: 180,
      pointsBalance: 250,
      badgeId: null,
      badge: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: applicantId,
      email: 'pemohon-mitra@pnongki.id',
      passwordHash: defaultPasswordHash,
      refreshTokenHash: null,
      fullName: 'Budi Pemilik Kedai',
      role: UserRole.MAHASISWA,
      isActive: true,
      avatarUrl: null,
      phoneNumber: '081300000005',
      campus: 'Universitas Padjadjaran',
      xpPoints: 90,
      pointsBalance: 50,
      badgeId: null,
      badge: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const details: Array<Record<string, any>> = [
    {
      id: '92000000-0000-0000-0000-000000000001',
      placeId: pendingPlaceId,
      description: 'Kafe halaman belakang dekat Dipatiukur.',
      openingHours: { weekday: '09:00 - 22:00', weekend: '09:00 - 23:00' },
      facilities: ['WiFi Kencang', 'Stopkontak'],
      recommendedMenu: 'Kopi Susu Kampus',
      menus: [],
      menuImages: [],
      venuePhotos: ['https://cdn.pnongki.id/places/pending-place.webp'],
      bookingUrl: null,
      contactPhone: '081300000004',
      instagram: '@kedai.pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: '92000000-0000-0000-0000-000000000002',
      placeId: partnerClaimPlaceId,
      description: 'Kedai nugas nyaman di area Dago Atas.',
      openingHours: { weekday: '08:00 - 23:00', weekend: '08:00 - 00:00' },
      facilities: ['WiFi 100 Mbps', 'Ruang AC'],
      recommendedMenu: 'Manual Brew V60',
      menus: [],
      menuImages: [],
      venuePhotos: ['https://cdn.pnongki.id/places/partner-claim.webp'],
      bookingUrl: null,
      contactPhone: '081300000005',
      instagram: '@dago.roast',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: '92000000-0000-0000-0000-000000000003',
      placeId: adminOwnedPlaceId,
      description: 'Spot contoh yang ditambahkan Admin.',
      openingHours: { weekday: '08:00 - 21:00', weekend: '08:00 - 21:00' },
      facilities: ['WiFi'],
      recommendedMenu: 'Matcha Latte',
      menus: [],
      menuImages: [],
      venuePhotos: [],
      bookingUrl: null,
      contactPhone: null,
      instagram: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const places: Array<Record<string, any>> = [
    {
      id: pendingPlaceId,
      slug: 'kedai-pending-du',
      name: 'Kedai Pending Dipatiukur',
      category: PlaceCategory.NONGKRONG,
      address: 'Jl. Dipatiukur No. 99, Bandung',
      city: 'Bandung',
      latitude: -6.8925,
      longitude: 107.6172,
      coverImageUrl: 'https://cdn.pnongki.id/places/pending-place.webp',
      rating: 0,
      reviewCount: 0,
      priceRange: 'Rp 18.000 - Rp 38.000',
      openStatus: 'Buka 09:00 - 22:00',
      isPartner: false,
      partnershipStatus: PartnershipStatus.NONE,
      status: PlaceStatus.PENDING,
      addedById: mahasiswaId,
      ownerId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: partnerClaimPlaceId,
      slug: 'dago-roast-house',
      name: 'Dago Roast House',
      category: PlaceCategory.NUGAS,
      address: 'Jl. Ir. H. Juanda No. 120, Bandung',
      city: 'Bandung',
      latitude: -6.8842,
      longitude: 107.6148,
      coverImageUrl: 'https://cdn.pnongki.id/places/partner-claim.webp',
      rating: 4.6,
      reviewCount: 12,
      priceRange: 'Rp 22.000 - Rp 50.000',
      openStatus: 'Buka 08:00 - 23:00',
      isPartner: false,
      partnershipStatus: PartnershipStatus.PENDING,
      status: PlaceStatus.PENDING,
      addedById: applicantId,
      ownerId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: adminOwnedPlaceId,
      slug: 'spot-kurasi-admin',
      name: 'Spot Kurasi Admin',
      category: PlaceCategory.NONGKRONG,
      address: 'Jl. Ganesha No. 10, Bandung',
      city: 'Bandung',
      latitude: -6.8915,
      longitude: 107.6107,
      coverImageUrl: null,
      rating: 4.5,
      reviewCount: 4,
      priceRange: 'Rp 15.000 - Rp 30.000',
      openStatus: 'Buka 08:00 - 21:00',
      isPartner: false,
      partnershipStatus: PartnershipStatus.PENDING,
      status: PlaceStatus.APPROVED,
      addedById: adminId,
      ownerId: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const businessClaims: Array<Record<string, any>> = [
    {
      id: '93000000-0000-0000-0000-000000000001',
      userId: applicantId,
      placeId: partnerClaimPlaceId,
      businessName: 'Dago Roast House',
      contactPerson: 'Budi (Owner)',
      whatsappNumber: '081300000005',
      socialMediaLink: '@dago.roast',
      status: BusinessClaimStatus.PENDING,
      adminNotes: '[PTR-101010] Pengajuan Kemitraan Resmi',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const notifications: Array<Record<string, any>> = [];

  const projectFields = (
    item: Record<string, any>,
    select?: Record<string, any>,
  ) => {
    if (!select) return { ...item };
    const projected: Record<string, any> = {};
    for (const [k, v] of Object.entries(select)) {
      if (v === true) projected[k] = item[k];
    }
    return projected;
  };

  const enrichPlace = (p: Record<string, any>, include?: Record<string, any>) => {
    const out: Record<string, any> = { ...p };
    if (include?.detail) {
      out.detail = details.find((d) => d.placeId === p.id) ?? null;
    }
    if (include?.addedBy) {
      const u = users.find((x) => x.id === p.addedById) ?? null;
      out.addedBy = u ? projectFields(u, include.addedBy.select) : null;
    }
    if (include?.owner) {
      const u = users.find((x) => x.id === p.ownerId) ?? null;
      out.owner = u ? projectFields(u, include.owner.select) : null;
    }
    if (include?.businessClaims) {
      const list = businessClaims
        .filter((c) => c.placeId === p.id)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .map((c) => ({
          ...c,
          ...(include.businessClaims.include?.user
            ? {
                user: (() => {
                  const u = users.find((x) => x.id === c.userId) ?? null;
                  return u
                    ? projectFields(u, include.businessClaims.include.user.select)
                    : null;
                })(),
              }
            : {}),
        }));
      out.businessClaims =
        typeof include.businessClaims.take === 'number'
          ? list.slice(0, include.businessClaims.take)
          : list;
    }
    return out;
  };

  const matchUserWhere = (u: Record<string, any>, where?: Record<string, any>) => {
    if (!where) return true;
    if (where.id && u.id !== where.id) return false;
    if (where.email && u.email !== where.email) return false;
    if (where.isActive !== undefined && u.isActive !== where.isActive) return false;
    if (where.role) {
      if (typeof where.role === 'string' && u.role !== where.role) return false;
      if (Array.isArray(where.role.in) && !where.role.in.includes(u.role)) {
        return false;
      }
    }
    if (Array.isArray(where.OR)) {
      const qMatch = where.OR.some((clause: any) => {
        if (clause.fullName?.contains) {
          return String(u.fullName)
            .toLowerCase()
            .includes(String(clause.fullName.contains).toLowerCase());
        }
        if (clause.email?.contains) {
          return String(u.email)
            .toLowerCase()
            .includes(String(clause.email.contains).toLowerCase());
        }
        if (clause.campus?.contains) {
          return String(u.campus)
            .toLowerCase()
            .includes(String(clause.campus.contains).toLowerCase());
        }
        return false;
      });
      if (!qMatch) return false;
    }
    return true;
  };

  const matchPlaceWhere = (p: Record<string, any>, where?: Record<string, any>) => {
    if (!where) return true;
    if (where.id && p.id !== where.id) return false;
    if (where.slug && p.slug !== where.slug) return false;
    if (where.status && p.status !== where.status) return false;
    if (
      where.partnershipStatus &&
      p.partnershipStatus !== where.partnershipStatus
    ) {
      return false;
    }
    if (Array.isArray(where.OR)) {
      const anyOr = where.OR.some((cond: any) => {
        if (cond.addedById && p.addedById === cond.addedById) return true;
        if (cond.ownerId && p.ownerId === cond.ownerId) return true;
        if (cond.isPartner !== undefined && p.isPartner === cond.isPartner) {
          return true;
        }
        if (cond.partnershipStatus?.in) {
          return cond.partnershipStatus.in.includes(p.partnershipStatus);
        }
        return false;
      });
      if (!anyOr) return false;
    }
    if (where.AND) {
      return matchPlaceWhere(p, where.AND);
    }
    return true;
  };

  const prismaStub: any = {
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(prismaStub),
    user: {
      findUnique: async ({ where, select }: any) => {
        const found = users.find((u) =>
          where?.id ? u.id === where.id : u.email === where?.email,
        );
        if (!found) return null;
        return select ? projectFields(found, select) : { ...found };
      },
      findMany: async ({ where, select }: any) => {
        return users
          .filter((u) => matchUserWhere(u, where))
          .map((u) => (select ? projectFields(u, select) : { ...u }));
      },
      create: async ({ data, select }: any) => {
        const created = {
          id: data.id || randomUUID(),
          xpPoints: 0,
          pointsBalance: 0,
          phoneNumber: null,
          avatarUrl: null,
          badgeId: null,
          badge: null,
          refreshTokenHash: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        users.unshift(created);
        return select ? projectFields(created, select) : { ...created };
      },
      update: async ({ where, data, select }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) return null;
        users[idx] = { ...users[idx], ...data, updatedAt: new Date() };
        return select ? projectFields(users[idx], select) : { ...users[idx] };
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (let i = 0; i < users.length; i += 1) {
          const u = users[i];
          const inIds = where?.id?.in ? where.id.in.includes(u.id) : true;
          const matchesRole = where?.role ? u.role === where.role : true;
          if (inIds && matchesRole) {
            users[i] = { ...u, ...data, updatedAt: new Date() };
            count += 1;
          }
        }
        return { count };
      },
      delete: async ({ where }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        const [removed] = idx >= 0 ? users.splice(idx, 1) : [null];
        return removed;
      },
    },
    place: {
      findUnique: async ({ where, include, select }: any) => {
        const found = places.find((p) =>
          where?.id ? p.id === where.id : p.slug === where?.slug,
        );
        if (!found) return null;
        if (select) return projectFields(found, select);
        return enrichPlace(found, include);
      },
      findMany: async ({ where, include }: any = {}) => {
        return places
          .filter((p) => matchPlaceWhere(p, where))
          .map((p) => enrichPlace(p, include));
      },
      count: async ({ where }: any) =>
        places.filter((p) => matchPlaceWhere(p, where)).length,
      update: async ({ where, data }: any) => {
        const idx = places.findIndex((p) => p.id === where.id);
        if (idx === -1) return null;
        places[idx] = { ...places[idx], ...data, updatedAt: new Date() };
        return { ...places[idx] };
      },
    },
    businessClaim: {
      findMany: async ({ where }: any) =>
        businessClaims.filter((c) => (!where?.placeId ? true : c.placeId === where.placeId)),
      count: async ({ where }: any) =>
        businessClaims.filter(
          (c) =>
            c.userId === where?.userId &&
            (where?.status?.in ? where.status.in.includes(c.status) : true),
        ).length,
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (let i = 0; i < businessClaims.length; i += 1) {
          const c = businessClaims[i];
          const placeMatch = where?.placeId ? c.placeId === where.placeId : true;
          const statusMatch = where?.status ? c.status === where.status : true;
          if (placeMatch && statusMatch) {
            businessClaims[i] = { ...c, ...data, updatedAt: new Date() };
            count += 1;
          }
        }
        return { count };
      },
      deleteMany: async ({ where }: any) => {
        let count = 0;
        for (let i = businessClaims.length - 1; i >= 0; i -= 1) {
          if (businessClaims[i].placeId === where?.placeId) {
            businessClaims.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      },
    },
    notification: {
      create: async ({ data }: any) => {
        const created = {
          id: randomUUID(),
          isRead: false,
          createdAt: new Date(),
          ...data,
        };
        notifications.push(created);
        return created;
      },
    },
  };

  return {
    prismaStub,
    ids: {
      superAdminId,
      adminId,
      ownerId,
      mahasiswaId,
      applicantId,
      pendingPlaceId,
      partnerClaimPlaceId,
      adminOwnedPlaceId,
    },
    state: { users, places, businessClaims, notifications },
  };
}

describe('Admin & Super Admin Portal (HTTP e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let configService: ConfigService;
  let store: ReturnType<typeof createStatefulAdminPortalPrisma>;

  let superAdminToken: string;
  let adminToken: string;
  let ownerToken: string;
  let mahasiswaToken: string;

  beforeAll(async () => {
    const defaultHash = await hash('Password123!', 10);
    store = createStatefulAdminPortalPrisma(defaultHash);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(store.prismaStub)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    jwtService = app.get(JwtService);
    configService = app.get(ConfigService);
    const accessSecret = resolveJwtSecret(configService, 'JWT_ACCESS_SECRET');

    const signAccess = (sub: string, email: string, role: UserRole) =>
      jwtService.signAsync(
        { sub, email, role, type: 'access' },
        { secret: accessSecret, expiresIn: '15m' },
      );

    superAdminToken = await signAccess(
      store.ids.superAdminId,
      'superadmin@admin.pnongki',
      UserRole.SUPER_ADMIN,
    );
    adminToken = await signAccess(
      store.ids.adminId,
      'admin@admin.pnongki',
      UserRole.ADMIN,
    );
    ownerToken = await signAccess(
      store.ids.ownerId,
      'owner@pnongki.id',
      UserRole.OWNER,
    );
    mahasiswaToken = await signAccess(
      store.ids.mahasiswaId,
      'mahasiswa@pnongki.id',
      UserRole.MAHASISWA,
    );
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Proteksi RBAC Endpoint Admin & Super Admin', () => {
    it('menolak pengguna MAHASISWA dan OWNER dengan 403 Forbidden pada endpoint Admin', async () => {
      await request(app.getHttpServer())
        .get('/api/places/admin/list')
        .expect(401);

      await request(app.getHttpServer())
        .get('/api/places/admin/list')
        .set('Authorization', `Bearer ${mahasiswaToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .put(`/api/places/${store.ids.pendingPlaceId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ status: 'APPROVED' })
        .expect(403);

      await request(app.getHttpServer())
        .put(`/api/places/${store.ids.partnerClaimPlaceId}/partnership-status`)
        .set('Authorization', `Bearer ${mahasiswaToken}`)
        .send({ partnershipStatus: 'APPROVED', isPartner: true })
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/users/admin/users')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/api/users/admin/users/${store.ids.mahasiswaId}/role`)
        .set('Authorization', `Bearer ${mahasiswaToken}`)
        .send({ role: 'OWNER' })
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/api/users/admin/users/${store.ids.mahasiswaId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ isActive: false })
        .expect(403);
    });

    it('membatasi daftar, pembuatan, dan pencabutan tim Admin hanya untuk SUPER_ADMIN', async () => {
      await request(app.getHttpServer())
        .get('/api/users/admin-list')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .post('/api/users/admin')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Admin Gelap',
          email: 'gelap@admin.pnongki',
          password: 'Password123!',
        })
        .expect(403);

      await request(app.getHttpServer())
        .delete(`/api/users/admin/${store.ids.adminId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);
    });
  });

  describe('Moderasi Pengajuan Tempat (+ Catatan & Notifikasi)', () => {
    it('mengizinkan ADMIN menolak lalu menyetujui tempat dengan catatan moderasi dan notifikasi ke pengaju', async () => {
      const listRes = await request(app.getHttpServer())
        .get('/api/places/admin/list')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(listRes.body)).toBe(true);
      expect(listRes.body.length).toBeGreaterThanOrEqual(2);

      const rejectRes = await request(app.getHttpServer())
        .put(`/api/places/${store.ids.pendingPlaceId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'rejected',
          notes: 'Pin lokasi di peta belum sesuai alamat Dipatiukur.',
        })
        .expect(200);

      expect(rejectRes.body.status).toBe('rejected');
      expect(rejectRes.body.moderationNote).toContain('Dipatiukur');

      const rejectNotif = store.state.notifications.find(
        (n) =>
          n.userId === store.ids.mahasiswaId &&
          n.type === 'place_rejected' &&
          n.message.includes('Dipatiukur'),
      );
      expect(rejectNotif).toBeDefined();

      const approveRes = await request(app.getHttpServer())
        .put(`/api/places/${store.ids.pendingPlaceId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'approved',
          notes: 'Koordinat lokasi sudah terverifikasi akurat.',
        })
        .expect(200);

      expect(approveRes.body.status).toBe('approved');
      const approveNotif = store.state.notifications.find(
        (n) =>
          n.userId === store.ids.mahasiswaId &&
          n.type === 'place_approved' &&
          n.message.includes('terverifikasi akurat'),
      );
      expect(approveNotif).toBeDefined();
    });
  });

  describe('Moderasi Klaim Kemitraan & Eskalasi Peran OWNER Atomik', () => {
    it('menaikkan peran pemohon ke OWNER, menautkan ownerId, mengaktifkan Mitra Resmi, dan mengirim notifikasi secara atomik', async () => {
      const approveRes = await request(app.getHttpServer())
        .put(`/api/places/${store.ids.partnerClaimPlaceId}/partnership-status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          partnershipStatus: 'approved',
          isPartner: true,
          notes: 'Dokumen usaha & foto outlet valid.',
        })
        .expect(200);

      expect(approveRes.body.isPartner).toBe(true);
      expect(approveRes.body.partnershipStatus).toBe('approved');
      expect(approveRes.body.status).toBe('approved');
      expect(approveRes.body.ownerId).toBe(store.ids.applicantId);

      const applicant = store.state.users.find(
        (u) => u.id === store.ids.applicantId,
      );
      expect(applicant?.role).toBe(UserRole.OWNER);

      const claim = store.state.businessClaims.find(
        (c) => c.placeId === store.ids.partnerClaimPlaceId,
      );
      expect(claim?.status).toBe(BusinessClaimStatus.APPROVED);

      const notif = store.state.notifications.find(
        (n) =>
          n.userId === store.ids.applicantId &&
          n.type === 'business_claim' &&
          n.targetUrl === '#owner-dashboard',
      );
      expect(notif).toBeDefined();
    });

    it('tidak menurunkan peran ADMIN saat menyetujui kemitraan pada tempat yang ditambahkan ADMIN', async () => {
      await request(app.getHttpServer())
        .put(`/api/places/${store.ids.adminOwnedPlaceId}/partnership-status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ partnershipStatus: 'APPROVED', isPartner: true })
        .expect(200);

      const adminUser = store.state.users.find((u) => u.id === store.ids.adminId);
      expect(adminUser?.role).toBe(UserRole.ADMIN);
    });
  });

  describe('Manajemen Pengguna (Filter, Peran, Suspend/Aktifkan)', () => {
    it('mendukung filter & pencarian pengguna, perubahan peran terproteksi, dan suspend akun', async () => {
      const filterRes = await request(app.getHttpServer())
        .get('/api/users/admin/users?role=OWNER&search=Budi')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(filterRes.body.users).toHaveLength(1);
      expect(filterRes.body.users[0].email).toBe('pemohon-mitra@pnongki.id');
      expect(filterRes.body.summary.total).toBeGreaterThanOrEqual(5);

      // ADMIN biasa tidak boleh mempromosikan user ke ADMIN atau mengubah SUPER_ADMIN
      await request(app.getHttpServer())
        .patch(`/api/users/admin/users/${store.ids.mahasiswaId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'ADMIN' })
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/api/users/admin/users/${store.ids.superAdminId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false })
        .expect(403);

      // ADMIN mengubah role MAHASISWA -> OWNER
      const roleRes = await request(app.getHttpServer())
        .patch(`/api/users/admin/users/${store.ids.mahasiswaId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'OWNER' })
        .expect(200);

      expect(roleRes.body.user.roleCode).toBe(UserRole.OWNER);

      // Suspend akun mahasiswa dan pastikan refreshTokenHash dibersihkan & login ditolak 403
      const suspendRes = await request(app.getHttpServer())
        .patch(`/api/users/admin/users/${store.ids.mahasiswaId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false, reason: 'Uji penangguhan sementara.' })
        .expect(200);

      expect(suspendRes.body.user.isActive).toBe(false);
      const suspendedUser = store.state.users.find(
        (u) => u.id === store.ids.mahasiswaId,
      );
      expect(suspendedUser?.refreshTokenHash).toBeNull();

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'mahasiswa@pnongki.id',
          password: 'Password123!',
        })
        .expect(403);

      // Aktifkan kembali akun
      const reactivateRes = await request(app.getHttpServer())
        .patch(`/api/users/admin/users/${store.ids.mahasiswaId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: true })
        .expect(200);

      expect(reactivateRes.body.user.isActive).toBe(true);
    });
  });

  describe('Pengelolaan Tim Admin oleh SUPER_ADMIN', () => {
    it('SUPER_ADMIN dapat melihat daftar, membuat akun admin baru, dan mencabut akses admin', async () => {
      const listRes = await request(app.getHttpServer())
        .get('/api/users/admin-list')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      expect(Array.isArray(listRes.body)).toBe(true);
      expect(
        listRes.body.some((a: any) => a.email === 'admin@admin.pnongki'),
      ).toBe(true);

      const createRes = await request(app.getHttpServer())
        .post('/api/users/admin')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Kurator Baru',
          email: 'kurator2@admin.pnongki',
          password: 'Password123!',
        })
        .expect(201);

      expect(createRes.body.success).toBe(true);
      expect(createRes.body.user.email).toBe('kurator2@admin.pnongki');
      expect(createRes.body.user.roleCode).toBe(UserRole.ADMIN);

      const createdId = createRes.body.user.id;
      await request(app.getHttpServer())
        .delete(`/api/users/admin/${createdId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      expect(store.state.users.some((u) => u.id === createdId)).toBe(false);

      // Tidak bisa hapus akun Super Admin sendiri
      await request(app.getHttpServer())
        .delete(`/api/users/admin/${store.ids.superAdminId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(400);
    });
  });
});

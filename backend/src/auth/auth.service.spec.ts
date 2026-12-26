import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { AuthService } from './auth.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function createConfigStub(): ConfigService {
  const values: Record<string, string> = {
    JWT_ACCESS_SECRET: 'unit-test-access-secret-minimum-32-chars',
    JWT_REFRESH_SECRET: 'unit-test-refresh-secret-minimum-32-chars',
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
  };
  return {
    get: (key: string) => values[key],
  } as unknown as ConfigService;
}

describe('AuthService', () => {
  const starterBadge = {
    id: 'badge-1',
    name: 'Warga Baru',
    tierName: 'Silver Member Card',
    minXp: 0,
    maxXp: 149,
    icon: 'eco',
    badgeColor: '#94A3B8',
  };

  let jwtService: JwtService;
  let configService: ConfigService;

  beforeEach(() => {
    jwtService = new JwtService();
    configService = createConfigStub();
  });

  it('rejects public registration with @admin.pnongki or non-gmail email domain', async () => {
    const prisma = { user: { findUnique: vi.fn() } } as unknown as PrismaService;
    const service = new AuthService(prisma, jwtService, configService);

    await expect(
      service.register({
        email: 'hacker@admin.pnongki',
        password: 'Password123!',
        fullName: 'Hacker',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.register({
        email: 'user@kampus.ac.id',
        password: 'Password123!',
        fullName: 'User Non Gmail',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 'existing-id' }),
      },
    } as unknown as PrismaService;
    const service = new AuthService(prisma, jwtService, configService);

    await expect(
      service.register({
        email: 'user@gmail.com',
        password: 'Password123!',
        fullName: 'Pengguna Satu',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('hashes password and stores sha256+bcrypt refreshTokenHash on register', async () => {
    let savedPasswordHash = '';
    let savedRefreshHash: string | null = null;

    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(async ({ data }) => {
          savedPasswordHash = data.passwordHash;
          return {
            id: 'user-1',
            email: data.email,
            passwordHash: data.passwordHash,
            refreshTokenHash: null,
            fullName: data.fullName,
            role: data.role,
            isActive: data.isActive,
            avatarUrl: null,
            phoneNumber: data.phoneNumber,
            campus: data.campus,
            xpPoints: 0,
            pointsBalance: 0,
            badgeId: data.badgeId,
            badge: starterBadge,
            createdAt: new Date('2026-01-01T00:00:00Z'),
          };
        }),
        update: vi.fn().mockImplementation(async ({ data }) => {
          savedRefreshHash = data.refreshTokenHash;
          return { refreshTokenHash: savedRefreshHash };
        }),
      },
      badge: {
        findFirst: vi.fn().mockResolvedValue(starterBadge),
      },
    } as unknown as PrismaService;

    const service = new AuthService(prisma, jwtService, configService);
    const result = await service.register({
      email: 'Pengguna@Gmail.com',
      password: 'Password123!',
      fullName: 'Pengguna Uji',
    });

    expect(result.user.email).toBe('pengguna@gmail.com');
    expect(result.user.role).toBe(UserRole.USER);
    expect(result.user.campus).toBeNull();
    expect(result.user.phoneNumber).toBeNull();
    expect('passwordHash' in result.user).toBe(false);
    expect('refreshTokenHash' in result.user).toBe(false);
    expect(savedPasswordHash).not.toBe('Password123!');
    expect(await compare('Password123!', savedPasswordHash)).toBe(true);
    expect(savedRefreshHash).toBeTruthy();
    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
  });

  it('rejects login when password is invalid or user is inactive', async () => {
    const activeHash = await hash('Password123!', 10);
    const prisma = {
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({
            id: 'u1',
            email: 'a@gmail.com',
            passwordHash: activeHash,
            isActive: true,
            role: UserRole.USER,
            badge: null,
          })
          .mockResolvedValueOnce({
            id: 'u2',
            email: 'b@gmail.com',
            passwordHash: activeHash,
            isActive: false,
            role: UserRole.USER,
            badge: null,
          }),
      },
    } as unknown as PrismaService;

    const service = new AuthService(prisma, jwtService, configService);

    await expect(
      service.login({ email: 'a@gmail.com', password: 'WrongPassword!' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    await expect(
      service.login({ email: 'b@gmail.com', password: 'Password123!' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rotates refresh tokens and rejects reuse of prior token', async () => {
    const passwordHash = await hash('Password123!', 10);
    const userRecord = {
      id: 'user-rot-1',
      email: 'rotasi@gmail.com',
      passwordHash,
      refreshTokenHash: null as string | null,
      fullName: 'Rotasi User',
      role: UserRole.USER,
      isActive: true,
      avatarUrl: null,
      phoneNumber: null,
      campus: null,
      xpPoints: 0,
      pointsBalance: 0,
      badgeId: starterBadge.id,
      badge: starterBadge,
      createdAt: new Date('2026-01-01T00:00:00Z'),
    };

    const prisma = {
      user: {
        findUnique: vi.fn().mockImplementation(async () => ({ ...userRecord })),
        update: vi.fn().mockImplementation(async ({ data }) => {
          userRecord.refreshTokenHash = data.refreshTokenHash;
          return { ...userRecord };
        }),
      },
    } as unknown as PrismaService;

    const service = new AuthService(prisma, jwtService, configService);
    const loginResult = await service.login({
      email: 'rotasi@gmail.com',
      password: 'Password123!',
    });

    const refreshed = await service.refresh({
      refreshToken: loginResult.refreshToken,
    });

    expect(refreshed.refreshToken).not.toBe(loginResult.refreshToken);
    expect(refreshed.accessToken).toBeTruthy();

    await expect(
      service.refresh({ refreshToken: loginResult.refreshToken }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects resetPassword when confirmation mismatches, email missing, or account inactive', async () => {
    const prisma = {
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 'u-inactive', isActive: false }),
      },
    } as unknown as PrismaService;
    const service = new AuthService(prisma, jwtService, configService);

    await expect(
      service.resetPassword({
        email: 'user@gmail.com',
        newPassword: 'PasswordBaru123!',
        confirmPassword: 'PasswordBeda123!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.resetPassword({
        email: 'tidakada@gmail.com',
        newPassword: 'PasswordBaru123!',
        confirmPassword: 'PasswordBaru123!',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);

    await expect(
      service.resetPassword({
        email: 'nonaktif@gmail.com',
        newPassword: 'PasswordBaru123!',
        confirmPassword: 'PasswordBaru123!',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('hashes new password and clears refreshTokenHash on resetPassword', async () => {
    let savedPasswordHash = '';
    let savedRefreshTokenHash: string | null | undefined;
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 'u-1', isActive: true }),
        update: vi.fn().mockImplementation(async ({ data }) => {
          savedPasswordHash = data.passwordHash;
          savedRefreshTokenHash = data.refreshTokenHash;
          return { id: 'u-1' };
        }),
      },
    } as unknown as PrismaService;
    const service = new AuthService(prisma, jwtService, configService);

    const res = await service.resetPassword({
      email: 'USER@GMAIL.COM',
      newPassword: 'PasswordBaru123!',
      confirmPassword: 'PasswordBaru123!',
    });

    expect(res.message).toContain('Kata sandi berhasil diperbarui');
    expect(await compare('PasswordBaru123!', savedPasswordHash)).toBe(true);
    expect(savedRefreshTokenHash).toBeNull();
  });
});

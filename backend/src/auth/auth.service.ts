import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { Prisma, UserRole } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AuthTokensResponse,
  AuthUserResponse,
  JwtPayload,
  resolveJwtSecret,
} from './auth.types.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RefreshTokenDto } from './dto/refresh-token.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';

const USER_WITH_BADGE_INCLUDE = {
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

type UserWithBadge = Prisma.UserGetPayload<{
  include: typeof USER_WITH_BADGE_INCLUDE;
}>;

// Pre-hash refresh token with SHA-256 before bcrypt so JWT length never hits bcrypt's 72-byte limit.
function digestRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function toAuthUser(user: UserWithBadge): AuthUserResponse {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
    avatarUrl: user.avatarUrl,
    phoneNumber: user.phoneNumber,
    campus: user.campus,
    xpPoints: user.xpPoints,
    pointsBalance: user.pointsBalance,
    badgeId: user.badgeId,
    badge: user.badge ?? null,
    createdAt: user.createdAt,
  };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(JwtService) private readonly jwtService: JwtService,
    @Inject(ConfigService) private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokensResponse> {
    const email = dto.email.trim().toLowerCase();

    if (email.endsWith('@admin.pnongki') || email.includes('@admin.pnongki')) {
      throw new BadRequestException(
        'Email tersebut tidak dapat digunakan untuk pendaftaran.',
      );
    }

    if (!email.endsWith('@gmail.com')) {
      throw new BadRequestException(
        'Gunakan alamat email @gmail.com untuk mendaftar.',
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email sudah terdaftar.');
    }

    const passwordHash = await hash(dto.password, 10);
    const starterBadge = await this.prisma.badge.findFirst({
      where: { minXp: { lte: 0 } },
      orderBy: { minXp: 'asc' },
      select: { id: true },
    });

    const createdUser = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName.trim(),
        role: UserRole.USER,
        isActive: true,
        campus: dto.campus?.trim() || null,
        phoneNumber: dto.phoneNumber?.trim() || null,
        badgeId: starterBadge?.id ?? null,
      },
      include: USER_WITH_BADGE_INCLUDE,
    });

    return this.issueSessionTokens(createdUser);
  }

  async login(dto: LoginDto): Promise<AuthTokensResponse> {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: USER_WITH_BADGE_INCLUDE,
    });

    if (!user) {
      throw new UnauthorizedException('Email atau kata sandi salah.');
    }

    const passwordValid = await compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Email atau kata sandi salah.');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Akun Anda sedang dinonaktifkan.');
    }

    return this.issueSessionTokens(user);
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthTokensResponse> {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(
        dto.refreshToken,
        {
          secret: resolveJwtSecret(this.configService, 'JWT_REFRESH_SECRET'),
        },
      );
    } catch {
      throw new UnauthorizedException(
        'Sesi Anda telah berakhir. Silakan masuk kembali.',
      );
    }

    if (payload.type !== 'refresh' || !payload.sub) {
      throw new UnauthorizedException(
        'Sesi Anda telah berakhir. Silakan masuk kembali.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: USER_WITH_BADGE_INCLUDE,
    });

    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Sesi tidak valid. Silakan masuk kembali.');
    }

    const tokenMatches = await compare(
      digestRefreshToken(dto.refreshToken),
      user.refreshTokenHash,
    );
    if (!tokenMatches) {
      throw new UnauthorizedException(
        'Sesi Anda sudah tidak berlaku. Silakan masuk kembali.',
      );
    }

    return this.issueSessionTokens(user);
  }

  async logout(userId: string): Promise<{ message: string }> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });

    return { message: 'Berhasil keluar dari sesi.' };
  }

  // NOTE: Direct reset without email/OTP verification is intended for local/demo environments only.
  // Replace with a signed single-use token sent via email before deploying publicly.
  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const email = dto.email.trim().toLowerCase();

    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Konfirmasi kata sandi tidak cocok.');
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, isActive: true },
    });

    if (!user) {
      throw new NotFoundException('Email tidak terdaftar.');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Akun Anda sedang dinonaktifkan.');
    }

    const passwordHash = await hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        refreshTokenHash: null,
      },
    });

    return {
      message: 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.',
    };
  }

  async getMe(userId: string): Promise<AuthUserResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: USER_WITH_BADGE_INCLUDE,
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Sesi pengguna tidak aktif.');
    }

    return toAuthUser(user);
  }

  private async issueSessionTokens(
    user: UserWithBadge,
  ): Promise<AuthTokensResponse> {
    const accessSecret = resolveJwtSecret(
      this.configService,
      'JWT_ACCESS_SECRET',
    );
    const refreshSecret = resolveJwtSecret(
      this.configService,
      'JWT_REFRESH_SECRET',
    );
    const accessExpiresIn = (this.configService.get<string>(
      'JWT_ACCESS_EXPIRES_IN',
    ) || '15m') as JwtSignOptions['expiresIn'];
    const refreshExpiresIn = (this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
    ) || '7d') as JwtSignOptions['expiresIn'];

    const accessPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    };

    const refreshPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'refresh',
      jti: randomUUID(),
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
      }),
    ]);

    const refreshTokenHash = await hash(digestRefreshToken(refreshToken), 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash },
    });

    return {
      user: toAuthUser(user),
      accessToken,
      refreshToken,
    };
  }
}

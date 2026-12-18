import type { ConfigService } from '@nestjs/config';
import type { UserRole } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: 'access' | 'refresh';
  jti?: string;
}

export interface AuthenticatedUser {
  sub: string;
  email: string;
  role: UserRole;
}

export interface AuthBadgeResponse {
  id: string;
  name: string;
  tierName: string;
  minXp: number;
  maxXp: number;
  icon: string;
  badgeColor: string;
}

export interface AuthUserResponse {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl: string | null;
  phoneNumber: string | null;
  campus: string | null;
  xpPoints: number;
  pointsBalance: number;
  badgeId: string | null;
  badge: AuthBadgeResponse | null;
  createdAt: Date;
}

export interface AuthTokensResponse {
  user: AuthUserResponse;
  accessToken: string;
  refreshToken: string;
}

const DEV_JWT_FALLBACKS: Record<
  'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET',
  string
> = {
  JWT_ACCESS_SECRET: 'pnongki-dev-access-secret-do-not-use-in-production',
  JWT_REFRESH_SECRET: 'pnongki-dev-refresh-secret-do-not-use-in-production',
};

export function resolveJwtSecret(
  configService: ConfigService,
  key: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET',
): string {
  const configured = configService.get<string>(key)?.trim();
  if (configured) {
    return configured;
  }
  if (configService.get<string>('NODE_ENV') === 'production') {
    throw new Error(`${key} environment variable is required in production.`);
  }
  return DEV_JWT_FALLBACKS[key];
}

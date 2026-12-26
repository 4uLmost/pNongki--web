import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';

export interface ThrottleRule {
  limit: number;
  ttl: number;
}

export type ThrottleOptions = Record<string, ThrottleRule>;

const THROTTLE_METADATA_KEY = 'pnongki:throttle';
const DEFAULT_RULE: ThrottleRule = { limit: 100, ttl: 60_000 };

export const Throttle = (options: ThrottleOptions) =>
  SetMetadata(THROTTLE_METADATA_KEY, options);

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, RateLimitBucket>();

  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const override = this.reflector.getAllAndOverride<ThrottleOptions>(
      THROTTLE_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );
    const rule = override?.default ?? DEFAULT_RULE;

    const forwarded = request.headers['x-forwarded-for'];
    const clientIp =
      (Array.isArray(forwarded)
        ? forwarded[0]
        : forwarded?.split(',')[0]
      )?.trim() ||
      request.ip ||
      'unknown';
    const routeKey = `${context.getClass().name}:${context.getHandler().name}`;
    const key = `${clientIp}:${routeKey}`;

    const now = Date.now();
    if (this.buckets.size > 5_000) {
      for (const [bucketKey, entry] of this.buckets) {
        if (entry.resetAt <= now) {
          this.buckets.delete(bucketKey);
        }
      }
    }

    const existing = this.buckets.get(key);
    const bucket: RateLimitBucket =
      existing && existing.resetAt > now
        ? existing
        : { count: 0, resetAt: now + rule.ttl };

    bucket.count += 1;
    this.buckets.set(key, bucket);

    const remaining = Math.max(0, rule.limit - bucket.count);
    const retryAfterSec = Math.max(
      1,
      Math.ceil((bucket.resetAt - now) / 1000),
    );
    response.setHeader('X-RateLimit-Limit', String(rule.limit));
    response.setHeader('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > rule.limit) {
      response.setHeader('Retry-After', String(retryAfterSec));
      throw new HttpException(
        'Terlalu banyak permintaan. Silakan coba lagi sebentar lagi.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}

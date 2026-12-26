import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import { json, type RequestHandler, urlencoded } from 'express';
import * as helmetModule from 'helmet';
import type { HelmetOptions } from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { InputSanitizationPipe } from './common/pipes/input-sanitization.pipe.js';

const MAX_JSON_BODY_BYTES = 2 * 1024 * 1024;

function parseAllowedOrigins(): string[] {
  const raw = process.env.FRONTEND_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function resolveJsonBodyLimit(rawLimit: string | undefined): number {
  const normalized = (rawLimit || '2mb').trim().toLowerCase();
  const match = /^(\d+(?:\.\d+)?)\s*(b|kb|mb)?$/.exec(normalized);
  if (!match) return MAX_JSON_BODY_BYTES;

  const amount = Number(match[1]);
  const unit = match[2] || 'b';
  const multiplier = unit === 'mb' ? 1024 * 1024 : unit === 'kb' ? 1024 : 1;
  const bytes = Math.floor(amount * multiplier);
  if (!Number.isFinite(bytes) || bytes <= 0) return MAX_JSON_BODY_BYTES;
  return Math.min(bytes, MAX_JSON_BODY_BYTES);
}

type HelmetMiddlewareFactory = (
  options?: Readonly<HelmetOptions>,
) => RequestHandler;

function resolveHelmetMiddleware(): HelmetMiddlewareFactory {
  const mod = helmetModule as unknown as {
    default?: HelmetMiddlewareFactory | { default?: HelmetMiddlewareFactory };
  };
  if (typeof mod === 'function') {
    return mod as unknown as HelmetMiddlewareFactory;
  }
  if (typeof mod.default === 'function') {
    return mod.default;
  }
  if (mod.default && typeof mod.default.default === 'function') {
    return mod.default.default;
  }
  throw new Error('Failed to resolve helmet middleware factory.');
}

export function configureApp(app: INestApplication): void {
  const bodyLimit = resolveJsonBodyLimit(process.env.JSON_BODY_LIMIT);
  const allowedOrigins = parseAllowedOrigins();
  const isVercel = Boolean(process.env.VERCEL);
  const helmet = resolveHelmetMiddleware();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      ...(isVercel ? { contentSecurityPolicy: false } : {}),
    }),
  );
  app.use(compression());
  app.use(json({ limit: bodyLimit }));
  app.use(urlencoded({ extended: true, limit: bodyLimit }));

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      const normalizedOrigin = origin?.replace(/\/+$/, '');
      if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new InputSanitizationPipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('pNongki! API')
    .setDescription('Dokumentasi REST API Backend pNongki!')
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
    ...(isVercel
      ? {
          customCssUrl:
            'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.35.0/swagger-ui.css',
          customJs: [
            'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.35.0/swagger-ui-bundle.js',
            'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.35.0/swagger-ui-standalone-preset.js',
          ],
        }
      : {}),
  });
}

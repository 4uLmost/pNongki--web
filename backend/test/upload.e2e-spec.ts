import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  R2StorageAdapter,
  type R2UploadObjectParams,
} from '../src/upload/r2-storage.adapter.js';
import { MAX_UPLOAD_FILE_BYTES } from '../src/upload/upload.constants.js';

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49,
  0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06,
  0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44,
  0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0d,
  0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42,
  0x60, 0x82,
]);
const VALID_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const VALID_WEBP = Buffer.from('RIFF\x18\x00\x00\x00WEBPVP8 \x0c\x00\x00\x00', 'latin1');

describe('Upload Media HTTP Boundary (e2e)', () => {
  let app: INestApplication<App>;
  let accessToken: string;
  let r2Stub: { uploadObject: ReturnType<typeof vi.fn> };

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.JWT_ACCESS_SECRET = 'e2e-upload-access-secret-minimum-32-chars';
    process.env.JWT_REFRESH_SECRET = 'e2e-upload-refresh-secret-minimum-32-chars';

    const passwordHash = await hash('Password123!', 10);
    const starterBadge = {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Warga Baru',
      tierName: 'Silver Member Card',
      minXp: 0,
      maxXp: 149,
      icon: 'eco',
      badgeColor: '#94A3B8',
    };
    const mockUser = {
      id: '40000000-0000-0000-0000-000000000001',
      email: 'uploader@pnongki.id',
      passwordHash,
      refreshTokenHash: null as string | null,
      fullName: 'Uploader Uji',
      role: UserRole.MAHASISWA,
      isActive: true,
      avatarUrl: null,
      phoneNumber: null,
      campus: 'ITB',
      xpPoints: 0,
      pointsBalance: 0,
      badgeId: starterBadge.id,
      badge: starterBadge,
      createdAt: new Date(),
    };

    const prismaStub = {
      $connect: vi.fn(),
      $disconnect: vi.fn(),
      user: {
        findUnique: vi.fn().mockImplementation(async ({ where }) => {
          if (where.email === mockUser.email || where.id === mockUser.id) {
            return { ...mockUser };
          }
          return null;
        }),
        update: vi.fn().mockImplementation(async ({ data }) => {
          Object.assign(mockUser, data);
          return { ...mockUser };
        }),
      },
    };

    r2Stub = {
      uploadObject: vi
        .fn()
        .mockImplementation(async ({ key }: R2UploadObjectParams) => ({
          url: `https://pub-test.r2.dev/${key}`,
          key,
        })),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaStub)
      .overrideProvider(R2StorageAdapter)
      .useValue(r2Stub)
      .compile();

    app = moduleFixture.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: mockUser.email, password: 'Password123!' })
      .expect(200);
    accessToken = loginRes.body.accessToken as string;
  });

  beforeEach(() => {
    r2Stub.uploadObject.mockClear();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('rejects unauthenticated requests with 401', async () => {
    await request(app.getHttpServer())
      .post('/api/upload')
      .attach('file', VALID_PNG, { filename: 'spot.png', contentType: 'image/png' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/upload')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .attach('file', VALID_PNG, { filename: 'spot.png', contentType: 'image/png' })
      .expect(401);

    expect(r2Stub.uploadObject).not.toHaveBeenCalled();
  });

  it('accepts valid PNG, JPEG, and WEBP uploads (201) and delegates to R2 adapter', async () => {
    const pngRes = await request(app.getHttpServer())
      .post('/api/upload?folder=places')
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', VALID_PNG, { filename: 'cover.png', contentType: 'image/png' })
      .expect(201);

    expect(pngRes.body).toMatchObject({
      mimeType: 'image/png',
      size: VALID_PNG.length,
    });
    expect(pngRes.body.key).toMatch(/^places\/\d{4}-\d{2}\/[0-9a-f-]+\.png$/);
    expect(pngRes.body.url).toBe(`https://pub-test.r2.dev/${pngRes.body.key}`);

    const jpgRes = await request(app.getHttpServer())
      .post('/api/upload?folder=feeds')
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', VALID_JPEG, { filename: 'thread.jpg', contentType: 'image/jpeg' })
      .expect(201);
    expect(jpgRes.body.mimeType).toBe('image/jpeg');
    expect(jpgRes.body.key).toMatch(/^feeds\/\d{4}-\d{2}\/[0-9a-f-]+\.jpg$/);

    const webpRes = await request(app.getHttpServer())
      .post('/api/upload')
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', VALID_WEBP, { filename: 'avatar.webp', contentType: 'image/webp' })
      .expect(201);
    expect(webpRes.body.mimeType).toBe('image/webp');
    expect(webpRes.body.key).toMatch(/^general\/\d{4}-\d{2}\/[0-9a-f-]+\.webp$/);

    expect(r2Stub.uploadObject).toHaveBeenCalledTimes(3);
  });

  it('rejects missing file, non-image file, spoofed file, invalid folder, and files over 2 MB with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/upload')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/upload')
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/upload')
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', Buffer.from('<svg></svg>'), {
        filename: 'vector.svg',
        contentType: 'image/svg+xml',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/upload')
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', Buffer.from('not-a-real-jpeg'), {
        filename: 'spoof.jpg',
        contentType: 'image/jpeg',
      })
      .expect(400);

    const oversized = Buffer.concat([
      VALID_PNG,
      Buffer.alloc(MAX_UPLOAD_FILE_BYTES + 1 - VALID_PNG.length),
    ]);
    await request(app.getHttpServer())
      .post('/api/upload')
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', oversized, {
        filename: 'too-big.png',
        contentType: 'image/png',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/upload?folder=../evil')
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', VALID_PNG, { filename: 'cover.png', contentType: 'image/png' })
      .expect(400);

    expect(r2Stub.uploadObject).not.toHaveBeenCalled();
  });

  it('documents POST /api/upload multipart/form-data and bearer security in Swagger', async () => {
    const docsRes = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    const uploadPost = docsRes.body.paths?.['/api/upload']?.post;
    expect(uploadPost).toBeDefined();
    expect(uploadPost.security).toEqual([{ bearer: [] }]);
    expect(
      uploadPost.requestBody?.content?.['multipart/form-data'],
    ).toBeDefined();
  });
});

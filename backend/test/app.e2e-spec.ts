import 'reflect-metadata';
import { Body, Controller, Get, INestApplication, Post } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { IsNotEmpty, IsString } from 'class-validator';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

class TestPayloadDto {
  @IsString()
  @IsNotEmpty()
  name!: string;
}

@Controller('test-pipeline')
class PipelineProbeController {
  @Post('echo')
  echo(@Body() body: TestPayloadDto) {
    return body;
  }

  @Get('prisma-duplicate')
  throwDuplicate() {
    throw new Prisma.PrismaClientKnownRequestError('Duplicate', {
      code: 'P2002',
      clientVersion: '6.19.0',
    });
  }

  @Get('prisma-missing')
  throwMissing() {
    throw new Prisma.PrismaClientKnownRequestError('Missing', {
      code: 'P2025',
      clientVersion: '6.19.0',
    });
  }

  @Get('prisma-fk')
  throwFk() {
    throw new Prisma.PrismaClientKnownRequestError('FK', {
      code: 'P2003',
      clientVersion: '6.19.0',
    });
  }
}

describe('NestJS HTTP Pipeline (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.PRISMA_SKIP_CONNECT = 'true';
    process.env.FRONTEND_URL = 'http://localhost:5173';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [PipelineProbeController],
    }).compile();

    app = moduleFixture.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns 200 with security headers', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);

    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('enforces strict CORS for allowed and disallowed origins', async () => {
    const allowed = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'http://localhost:5173')
      .expect(200);

    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );

    const blocked = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'https://evil.example.com')
      .expect(200);

    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('exposes Swagger OpenAPI spec with bearer auth scheme', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(res.body.components?.securitySchemes?.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
    expect(res.body.paths).toHaveProperty('/api/health');
    expect(res.body.paths).toHaveProperty('/api/auth/login');
    expect(res.body.paths).toHaveProperty('/api/upload');
    expect(res.body.paths).toHaveProperty('/api/places');
    expect(res.body.paths).toHaveProperty('/api/posts');
    expect(res.body.paths).toHaveProperty('/api/rewards');
    expect(res.body.paths).toHaveProperty('/api/users/profile');
    expect(res.body.paths).toHaveProperty('/api/ai/recommend');
  });

  it('rejects JSON payloads larger than 2 MB with 413', async () => {
    const oversizedName = 'a'.repeat(2 * 1024 * 1024 + 512);
    await request(app.getHttpServer())
      .post('/api/test-pipeline/echo')
      .send({ name: oversizedName })
      .expect(413);
  });

  it('rejects invalid and non-whitelisted DTO payloads with uniform 400 error', async () => {
    const missingField = await request(app.getHttpServer())
      .post('/api/test-pipeline/echo')
      .send({ name: '' })
      .expect(400);

    expect(missingField.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      path: '/api/test-pipeline/echo',
    });
    expect(missingField.body.timestamp).toBeTypeOf('string');

    const extraField = await request(app.getHttpServer())
      .post('/api/test-pipeline/echo')
      .send({ name: 'Kopi', extraHack: true })
      .expect(400);

    expect(extraField.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      path: '/api/test-pipeline/echo',
    });
  });

  it('sanitizes HTML and script tags on valid DTO payloads', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/test-pipeline/echo')
      .send({ name: '  <script>alert(1)</script><b>Kopi</b>  ' })
      .expect(201);

    expect(res.body).toEqual({ name: 'Kopi' });
  });

  it('maps Prisma error codes and unknown routes to uniform global error format', async () => {
    const duplicate = await request(app.getHttpServer())
      .get('/api/test-pipeline/prisma-duplicate')
      .expect(409);
    expect(duplicate.body).toMatchObject({
      statusCode: 409,
      error: 'Conflict',
      path: '/api/test-pipeline/prisma-duplicate',
    });

    const missing = await request(app.getHttpServer())
      .get('/api/test-pipeline/prisma-missing')
      .expect(404);
    expect(missing.body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      path: '/api/test-pipeline/prisma-missing',
    });

    const fk = await request(app.getHttpServer())
      .get('/api/test-pipeline/prisma-fk')
      .expect(400);
    expect(fk.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      path: '/api/test-pipeline/prisma-fk',
    });

    const notFound = await request(app.getHttpServer())
      .get('/api/not-found-route')
      .expect(404);
    expect(notFound.body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      path: '/api/not-found-route',
    });
  });
});

import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function createMockHost(url = '/api/test') {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ method: 'POST', url, originalUrl: url }),
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

function makePrismaKnownError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: '6.19.0',
  });
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it('maps Prisma P2002 to 409 Conflict', () => {
    const { host, status, json } = createMockHost('/api/auth/register');
    filter.catch(makePrismaKnownError('P2002'), host);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        error: 'Conflict',
        path: '/api/auth/register',
      }),
    );
  });

  it('maps Prisma P2025 to 404 Not Found', () => {
    const { host, status, json } = createMockHost('/api/places/123');
    filter.catch(makePrismaKnownError('P2025'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        error: 'Not Found',
        path: '/api/places/123',
      }),
    );
  });

  it('maps Prisma P2003 to 400 Bad Request', () => {
    const { host, status, json } = createMockHost('/api/posts');
    filter.catch(makePrismaKnownError('P2003'), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        path: '/api/posts',
      }),
    );
  });

  it('preserves HttpException status and validation messages', () => {
    const { host, status, json } = createMockHost('/api/places');
    filter.catch(new BadRequestException(['name wajib diisi']), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        message: ['name wajib diisi'],
      }),
    );
  });

  it('masks unknown errors behind 500 Internal Server Error', () => {
    const { host, status, json } = createMockHost('/api/crash');
    filter.catch(new Error('sensitive db string'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Terjadi kendala sementara. Silakan coba lagi beberapa saat lagi.',
      }),
    );
  });

  it('maps Express body-parser entity.too.large to 413 Payload Too Large', () => {
    const { host, status, json } = createMockHost('/api/places');
    const oversizedErr = Object.assign(new Error('request entity too large'), {
      type: 'entity.too.large',
      status: 413,
      statusCode: 413,
    });
    filter.catch(oversizedErr, host);

    expect(status).toHaveBeenCalledWith(413);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 413,
        error: 'Payload Too Large',
        path: '/api/places',
      }),
    );
  });
});

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

const HTTP_ERROR_LABELS: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  413: 'Payload Too Large',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const resolved = this.resolveException(exception, request);

    response.status(resolved.statusCode).json({
      statusCode: resolved.statusCode,
      error: resolved.error,
      message: resolved.message,
      timestamp: new Date().toISOString(),
      path: request.originalUrl || request.url,
    });
  }

  private resolveException(
    exception: unknown,
    request: Request,
  ): { statusCode: number; error: string; message: string | string[] } {
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        return {
          statusCode: HttpStatus.CONFLICT,
          error: 'Conflict',
          message: 'Data sudah terdaftar.',
        };
      }
      if (exception.code === 'P2025') {
        return {
          statusCode: HttpStatus.NOT_FOUND,
          error: 'Not Found',
          message: 'Data tidak ditemukan.',
        };
      }
      if (exception.code === 'P2003') {
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          error: 'Bad Request',
          message: 'Data terkait tidak ditemukan atau tidak valid.',
        };
      }
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message: 'Data yang dikirim tidak valid. Silakan periksa kembali.',
      };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const body = exception.getResponse();

      if (typeof body === 'string') {
        return {
          statusCode,
          error: HTTP_ERROR_LABELS[statusCode] || 'Error',
          message: body,
        };
      }

      const obj = body as { message?: string | string[]; error?: string };
      return {
        statusCode,
        error: obj.error || HTTP_ERROR_LABELS[statusCode] || 'Error',
        message: obj.message ?? exception.message,
      };
    }

    if (typeof exception === 'object' && exception !== null) {
      const expressErr = exception as {
        type?: unknown;
        status?: unknown;
        statusCode?: unknown;
      };
      if (
        expressErr.type === 'entity.too.large' ||
        expressErr.status === HttpStatus.PAYLOAD_TOO_LARGE ||
        expressErr.statusCode === HttpStatus.PAYLOAD_TOO_LARGE
      ) {
        return {
          statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
          error: HTTP_ERROR_LABELS[413],
          message: 'Ukuran data terlalu besar (maksimal 2 MB).',
        };
      }
      if (expressErr.type === 'entity.parse.failed') {
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          error: HTTP_ERROR_LABELS[400],
          message: 'Format data tidak valid.',
        };
      }
    }

    const trace = exception instanceof Error ? exception.stack : String(exception);
    this.logger.error(`Unhandled error on ${request.method} ${request.url}`, trace);

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Terjadi kendala sementara. Silakan coba lagi beberapa saat lagi.',
    };
  }
}

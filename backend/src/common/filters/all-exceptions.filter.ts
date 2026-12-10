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
          message: 'Referensi relasi data tidak valid.',
        };
      }
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message: 'Parameter query basis data tidak valid.',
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

    const trace = exception instanceof Error ? exception.stack : String(exception);
    this.logger.error(`Unhandled error on ${request.method} ${request.url}`, trace);

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Terjadi kesalahan internal pada server.',
    };
  }
}

import {
  ArgumentsHost,
  Catch,
  Controller,
  ExceptionFilter,
  HttpCode,
  HttpStatus,
  Inject,
  PayloadTooLargeException,
  Post,
  Query,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UploadQueryDto } from './dto/upload-query.dto.js';
import {
  MULTER_HARD_LIMIT_BYTES,
  type UploadedImageFile,
} from './upload.constants.js';
import { UploadService } from './upload.service.js';

@Catch(PayloadTooLargeException)
class UploadSizeExceptionFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    response.status(HttpStatus.BAD_REQUEST).json({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      message: 'Ukuran berkas maksimal 2 MB.',
      timestamp: new Date().toISOString(),
      path: request.originalUrl || request.url,
    });
  }
}

@ApiTags('Upload')
@ApiBearerAuth('bearer')
@Controller('upload')
export class UploadController {
  constructor(
    @Inject(UploadService)
    private readonly uploadService: UploadService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  @UseFilters(UploadSizeExceptionFilter)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        files: 1,
        fileSize: MULTER_HARD_LIMIT_BYTES,
      },
    }),
  )
  @ApiOperation({
    summary: 'Unggah gambar ke Cloudflare R2 (JPG, JPEG, PNG, WEBP, maks 2 MB)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Gambar berhasil diunggah dan mengembalikan URL publik CDN.',
    schema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          example:
            'https://pub-2db9859373a64c7e81ec7c116af12a4d.r2.dev/places/2026-12/uuid.webp',
        },
        key: { type: 'string', example: 'places/2026-12/uuid.webp' },
        mimeType: { type: 'string', example: 'image/webp' },
        size: { type: 'number', example: 245760 },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Berkas kosong, format tidak diizinkan, atau melebihi 2 MB.',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau tidak ada.' })
  async uploadImage(
    @UploadedFile() file: UploadedImageFile | undefined,
    @Query() query: UploadQueryDto,
  ) {
    return this.uploadService.uploadImage(file, query.folder ?? 'general');
  }
}

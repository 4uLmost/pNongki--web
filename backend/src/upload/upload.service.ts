import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { R2StorageAdapter } from './r2-storage.adapter.js';
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIMES,
  type AllowedImageMime,
  MAX_UPLOAD_FILE_BYTES,
  MIME_TO_EXTENSION,
  type UploadedImageFile,
  type UploadFolder,
  type UploadImageResult,
} from './upload.constants.js';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function detectImageMime(buffer: Buffer): AllowedImageMime | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }

  if (
    buffer.length >= PNG_SIGNATURE.length &&
    PNG_SIGNATURE.every((byte, idx) => buffer[idx] === byte)
  ) {
    return 'image/png';
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

function normalizeMimeType(mimetype: string | undefined): string {
  const normalized = (mimetype || '').trim().toLowerCase();
  if (normalized === 'image/jpg') {
    return 'image/jpeg';
  }
  return normalized;
}

@Injectable()
export class UploadService {
  constructor(
    @Inject(R2StorageAdapter)
    private readonly r2Storage: R2StorageAdapter,
  ) {}

  async uploadImage(
    file: UploadedImageFile | undefined,
    folder: UploadFolder = 'general',
  ): Promise<UploadImageResult> {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Berkas gambar wajib diunggah.');
    }

    const actualSize = file.buffer.length;
    if (
      file.size > MAX_UPLOAD_FILE_BYTES ||
      actualSize > MAX_UPLOAD_FILE_BYTES
    ) {
      throw new BadRequestException('Ukuran berkas maksimal 2 MB.');
    }

    const declaredMime = normalizeMimeType(file.mimetype);
    if (!ALLOWED_IMAGE_MIMES.has(declaredMime as AllowedImageMime)) {
      throw new BadRequestException(
        'Format berkas tidak valid. Gunakan gambar JPG, JPEG, PNG, atau WEBP.',
      );
    }

    const ext = extname(file.originalname || '').toLowerCase();
    if (ext && !ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      throw new BadRequestException(
        'Format berkas tidak valid. Gunakan gambar JPG, JPEG, PNG, atau WEBP.',
      );
    }

    // Verify magic bytes so renamed non-image files cannot pass header checks.
    const detectedMime = detectImageMime(file.buffer);
    if (!detectedMime || detectedMime !== declaredMime) {
      throw new BadRequestException(
        'Format berkas tidak valid. Gunakan gambar JPG, JPEG, PNG, atau WEBP.',
      );
    }

    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const extension = MIME_TO_EXTENSION[detectedMime];
    const key = `${folder}/${year}-${month}/${randomUUID()}.${extension}`;

    const uploaded = await this.r2Storage.uploadObject({
      key,
      body: file.buffer,
      contentType: detectedMime,
    });

    return {
      url: uploaded.url,
      key: uploaded.key,
      mimeType: detectedMime,
      size: actualSize,
    };
  }
}

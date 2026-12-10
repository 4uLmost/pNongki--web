import { BadRequestException } from '@nestjs/common';
import type { R2StorageAdapter } from './r2-storage.adapter.js';
import {
  MAX_UPLOAD_FILE_BYTES,
  type UploadedImageFile,
} from './upload.constants.js';
import { UploadService } from './upload.service.js';

const PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const WEBP_HEADER = Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 ', 'latin1');

function makeFile(
  overrides: Partial<UploadedImageFile> = {},
): UploadedImageFile {
  return {
    originalname: 'photo.png',
    mimetype: 'image/png',
    size: PNG_HEADER.length,
    buffer: PNG_HEADER,
    ...overrides,
  };
}

describe('UploadService', () => {
  let uploadObject: ReturnType<typeof vi.fn>;
  let service: UploadService;

  beforeEach(() => {
    uploadObject = vi.fn().mockImplementation(async ({ key }) => ({
      url: `https://pub-test.r2.dev/${key}`,
      key,
    }));
    service = new UploadService({
      uploadObject,
    } as unknown as R2StorageAdapter);
  });

  it('uploads valid PNG, JPEG, and WEBP images to folder-prefixed keys', async () => {
    const pngRes = await service.uploadImage(makeFile(), 'places');
    expect(pngRes.url).toMatch(
      /^https:\/\/pub-test\.r2\.dev\/places\/\d{4}-\d{2}\/[0-9a-f-]+\.png$/,
    );
    expect(pngRes.mimeType).toBe('image/png');
    expect(pngRes.size).toBe(PNG_HEADER.length);

    const jpgRes = await service.uploadImage(
      makeFile({
        originalname: 'cover.JPEG',
        mimetype: 'image/jpeg',
        size: JPEG_HEADER.length,
        buffer: JPEG_HEADER,
      }),
      'feeds',
    );
    expect(jpgRes.key).toMatch(/^feeds\/\d{4}-\d{2}\/[0-9a-f-]+\.jpg$/);
    expect(jpgRes.mimeType).toBe('image/jpeg');

    const webpRes = await service.uploadImage(
      makeFile({
        originalname: 'menu.webp',
        mimetype: 'image/webp',
        size: WEBP_HEADER.length,
        buffer: WEBP_HEADER,
      }),
      'menus',
    );
    expect(webpRes.key).toMatch(/^menus\/\d{4}-\d{2}\/[0-9a-f-]+\.webp$/);
    expect(webpRes.mimeType).toBe('image/webp');
    expect(uploadObject).toHaveBeenCalledTimes(3);
  });

  it('rejects missing or empty files', async () => {
    await expect(service.uploadImage(undefined, 'general')).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.uploadImage(
        makeFile({ buffer: Buffer.alloc(0), size: 0 }),
        'general',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects files larger than 2 MB', async () => {
    const oversized = Buffer.concat([
      PNG_HEADER,
      Buffer.alloc(MAX_UPLOAD_FILE_BYTES + 1 - PNG_HEADER.length),
    ]);
    await expect(
      service.uploadImage(
        makeFile({ buffer: oversized, size: oversized.length }),
        'places',
      ),
    ).rejects.toThrow(BadRequestException);
    expect(uploadObject).not.toHaveBeenCalled();
  });

  it('rejects unsupported MIME types, disallowed extensions, and spoofed headers', async () => {
    await expect(
      service.uploadImage(
        makeFile({
          originalname: 'doc.pdf',
          mimetype: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4'),
          size: 8,
        }),
        'general',
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.uploadImage(
        makeFile({
          originalname: 'icon.svg',
          mimetype: 'image/svg+xml',
          buffer: Buffer.from('<svg></svg>'),
          size: 11,
        }),
        'general',
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.uploadImage(
        makeFile({
          originalname: 'fake.jpg',
          mimetype: 'image/jpeg',
          buffer: Buffer.from('not-actually-jpeg'),
          size: 17,
        }),
        'general',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(uploadObject).not.toHaveBeenCalled();
  });
});

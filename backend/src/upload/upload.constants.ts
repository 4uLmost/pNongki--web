export const MAX_UPLOAD_FILE_BYTES = 2 * 1024 * 1024;
export const MULTER_HARD_LIMIT_BYTES = 10 * 1024 * 1024;

export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export const ALLOWED_IMAGE_MIMES = new Set<AllowedImageMime>([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
]);

export const MIME_TO_EXTENSION: Record<AllowedImageMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const ALLOWED_UPLOAD_FOLDERS = [
  'general',
  'places',
  'menus',
  'feeds',
  'avatars',
  'rewards',
  'promotions',
  'reviews',
] as const;

export type UploadFolder = (typeof ALLOWED_UPLOAD_FOLDERS)[number];

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface UploadImageResult {
  url: string;
  key: string;
  mimeType: AllowedImageMime;
  size: number;
}

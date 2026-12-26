import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'refreshToken',
  'token',
]);

function stripHtmlTags(input: string): string {
  return input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

@Injectable()
export class InputSanitizationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type === 'custom' || Buffer.isBuffer(value)) {
      return value;
    }
    return this.sanitizeValue(value);
  }

  private sanitizeValue(value: unknown, key?: string): unknown {
    if (key && SENSITIVE_KEYS.has(key)) {
      return value;
    }

    if (typeof value === 'string') {
      return stripHtmlTags(value);
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.sanitizeValue(item));
    }

    if (isPlainObject(value)) {
      const sanitized: Record<string, unknown> = {};
      for (const [entryKey, entryVal] of Object.entries(value)) {
        sanitized[entryKey] = this.sanitizeValue(entryVal, entryKey);
      }
      return sanitized;
    }

    return value;
  }
}

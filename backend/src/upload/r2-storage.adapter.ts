import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface R2UploadObjectParams {
  key: string;
  body: Buffer;
  contentType: string;
}

export interface R2UploadObjectResult {
  url: string;
  key: string;
}

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return (
    trimmed.length === 0 ||
    trimmed.startsWith('your-') ||
    trimmed.includes('your-bucket-id')
  );
}

@Injectable()
export class R2StorageAdapter {
  private client: S3Client | null = null;
  private cachedEndpoint = '';
  private cachedAccessKeyId = '';

  constructor(
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {}

  private resolveConfig(): {
    accountId: string;
    accessKeyId: string;
    secretAccessKey: string;
    bucketName: string;
    publicUrl: string;
  } {
    const accountId = this.configService.get<string>('R2_ACCOUNT_ID')?.trim();
    const accessKeyId = this.configService
      .get<string>('R2_ACCESS_KEY_ID')
      ?.trim();
    const secretAccessKey = this.configService
      .get<string>('R2_SECRET_ACCESS_KEY')
      ?.trim();
    const bucketName = this.configService.get<string>('R2_BUCKET_NAME')?.trim();
    const publicUrl = this.configService.get<string>('R2_PUBLIC_URL')?.trim();

    if (
      isPlaceholder(accountId) ||
      isPlaceholder(accessKeyId) ||
      isPlaceholder(secretAccessKey) ||
      isPlaceholder(bucketName) ||
      isPlaceholder(publicUrl)
    ) {
      throw new ServiceUnavailableException(
        'Layanan unggah foto sedang tidak tersedia. Silakan coba lagi nanti.',
      );
    }

    return {
      accountId: accountId!,
      accessKeyId: accessKeyId!,
      secretAccessKey: secretAccessKey!,
      bucketName: bucketName!,
      publicUrl: publicUrl!.replace(/\/+$/, ''),
    };
  }

  private getClient(
    accountId: string,
    accessKeyId: string,
    secretAccessKey: string,
  ): S3Client {
    const endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
    if (
      !this.client ||
      this.cachedEndpoint !== endpoint ||
      this.cachedAccessKeyId !== accessKeyId
    ) {
      this.client = new S3Client({
        region: 'auto',
        endpoint,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
      this.cachedEndpoint = endpoint;
      this.cachedAccessKeyId = accessKeyId;
    }
    return this.client;
  }

  async uploadObject(
    params: R2UploadObjectParams,
  ): Promise<R2UploadObjectResult> {
    const { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl } =
      this.resolveConfig();

    const client = this.getClient(accountId, accessKeyId, secretAccessKey);

    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: params.key,
        Body: params.body,
        ContentType: params.contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    return {
      url: `${publicUrl}/${params.key}`,
      key: params.key,
    };
  }
}

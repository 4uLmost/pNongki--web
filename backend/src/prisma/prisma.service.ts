import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    if (process.env.PRISMA_SKIP_CONNECT === 'true' || !process.env.DATABASE_URL) {
      this.logger.warn(
        'Koneksi Prisma dilewati (PRISMA_SKIP_CONNECT=true atau DATABASE_URL belum diisi).',
      );
      return;
    }

    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    if (process.env.PRISMA_SKIP_CONNECT === 'true' || !process.env.DATABASE_URL) {
      return;
    }

    await this.$disconnect();
  }
}

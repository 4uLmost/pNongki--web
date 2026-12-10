import { Injectable, Logger } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);
  private clientInstance: SupabaseClient | null = null;
  private adminClientInstance: SupabaseClient | null = null;

  private getRequiredConfig(): { url: string; publishableKey: string; secretKey?: string } {
    const url = process.env.SUPABASE_URL?.trim();
    const publishableKey = process.env.SUPABASE_ANON_KEY?.trim();
    const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!url || !publishableKey) {
      throw new Error(
        'SUPABASE_URL dan key Supabase belum dikonfigurasi di environment.',
      );
    }

    return { url, publishableKey, secretKey };
  }

  getClient(): SupabaseClient {
    if (!this.clientInstance) {
      const { url, publishableKey } = this.getRequiredConfig();
      this.clientInstance = createClient(url, publishableKey);
    }
    return this.clientInstance;
  }

  getAdminClient(): SupabaseClient {
    if (!this.adminClientInstance) {
      const { url, publishableKey, secretKey } = this.getRequiredConfig();
      const key = secretKey || publishableKey;
      if (!secretKey) {
        this.logger.warn(
          'SUPABASE_SERVICE_ROLE_KEY belum diisi; memakai SUPABASE_ANON_KEY.',
        );
      }
      this.adminClientInstance = createClient(url, key, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });
    }
    return this.adminClientInstance;
  }
}

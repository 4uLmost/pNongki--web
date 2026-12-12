import { GoogleGenAI, Type } from '@google/genai';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const GEMINI_CLIENT_ADAPTER = 'GEMINI_CLIENT_ADAPTER';

export const GEMINI_SCHEMA_TYPES = Type;

export interface GeminiStructuredJsonOptions {
  systemInstruction: string;
  prompt: string;
  responseSchema: Record<string, unknown>;
  timeoutMs?: number;
  temperature?: number;
}

export interface GeminiClientPort {
  isConfigured(): boolean;
  getModelName(): string;
  generateStructuredJson<T>(options: GeminiStructuredJsonOptions): Promise<T>;
}

@Injectable()
export class GeminiClientAdapter implements GeminiClientPort {
  private readonly logger = new Logger(GeminiClientAdapter.name);
  private readonly apiKey: string;
  private readonly model: string;
  private readonly useVertexAi: boolean;
  private client: GoogleGenAI | null = null;

  constructor(
    @Inject(ConfigService) private readonly configService: ConfigService,
  ) {
    this.apiKey = (this.configService.get<string>('GEMINI_API_KEY') || '').trim();
    this.model =
      (this.configService.get<string>('GEMINI_MODEL') || 'gemini-2.5-flash').trim() ||
      'gemini-2.5-flash';
    const explicitVertex =
      (this.configService.get<string>('GEMINI_USE_VERTEXAI') || '').toLowerCase() === 'true';
    this.useVertexAi = explicitVertex || this.apiKey.startsWith('AQ.');
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0 && !this.apiKey.startsWith('your-');
  }

  getModelName(): string {
    return this.model;
  }

  private getClient(): GoogleGenAI {
    if (!this.client) {
      this.client = new GoogleGenAI(
        this.useVertexAi
          ? { vertexai: true, apiKey: this.apiKey }
          : { apiKey: this.apiKey },
      );
    }
    return this.client;
  }

  async generateStructuredJson<T>(
    options: GeminiStructuredJsonOptions,
  ): Promise<T> {
    if (!this.isConfigured()) {
      throw new Error('GEMINI_API_KEY belum dikonfigurasi pada environment backend.');
    }

    const timeoutMs = options.timeoutMs ?? 12_000;
    const client = this.getClient();

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    try {
      const response = await Promise.race([
        client.models.generateContent({
          model: this.model,
          contents: options.prompt,
          config: {
            systemInstruction: options.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: options.responseSchema,
            temperature: options.temperature ?? 0.3,
          },
        }),
        new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new Error(`Gemini request melebihi batas waktu (${timeoutMs} ms).`));
          }, timeoutMs);
        }),
      ]);

      const rawText = (response?.text || '').trim();
      if (!rawText) {
        throw new Error('Respons Gemini API kosong.');
      }

      const sanitized = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      return JSON.parse(sanitized) as T;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal memanggil Gemini API.';
      this.logger.warn(`Gemini call failed (${this.model}): ${message}`);
      throw error;
    } finally {
      if (timeoutHandle) {
        clearTimeout(timeoutHandle);
      }
    }
  }
}

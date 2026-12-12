import { Module } from '@nestjs/common';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { GEMINI_CLIENT_ADAPTER, GeminiClientAdapter } from './gemini.adapter.js';

@Module({
  controllers: [AiController],
  providers: [
    {
      provide: GEMINI_CLIENT_ADAPTER,
      useClass: GeminiClientAdapter,
    },
    AiService,
  ],
  exports: [GEMINI_CLIENT_ADAPTER, AiService],
})
export class AiModule {}

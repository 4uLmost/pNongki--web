import { Module } from '@nestjs/common';
import { R2StorageAdapter } from './r2-storage.adapter.js';
import { UploadController } from './upload.controller.js';
import { UploadService } from './upload.service.js';

@Module({
  controllers: [UploadController],
  providers: [R2StorageAdapter, UploadService],
  exports: [UploadService, R2StorageAdapter],
})
export class UploadModule {}

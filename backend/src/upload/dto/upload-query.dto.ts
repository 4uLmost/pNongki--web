import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import {
  ALLOWED_UPLOAD_FOLDERS,
  type UploadFolder,
} from '../upload.constants.js';

export class UploadQueryDto {
  @ApiPropertyOptional({
    enum: ALLOWED_UPLOAD_FOLDERS,
    default: 'general',
    description: 'Subfolder tujuan penyimpanan objek di bucket Cloudflare R2',
  })
  @IsOptional()
  @IsIn(ALLOWED_UPLOAD_FOLDERS, {
    message: 'Folder tujuan upload tidak valid.',
  })
  folder?: UploadFolder;
}

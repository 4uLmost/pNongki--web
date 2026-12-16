import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { QueryPostsDto } from './dto/query-posts.dto.js';
import {
  type CreateCommentResponse,
  type CreatePostResponse,
  type DeletePostResponse,
  type PaginatedPostsResponse,
  type ToggleLikeResponse,
  FeedsService,
} from './feeds.service.js';

@ApiTags('Feeds')
@Controller('posts')
export class FeedsController {
  constructor(
    @Inject(FeedsService) private readonly feedsService: FeedsService,
  ) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary:
      'Daftar linimasa Feeds komunitas dengan paginasi, filter postType, dan komentar bersarang',
  })
  @ApiOkResponse({
    description: 'Daftar postingan terpaginasi beserta metadata halaman',
  })
  @ApiBadRequestResponse({ description: 'Parameter query tidak valid' })
  async getPosts(
    @Query() query: QueryPostsDto,
    @CurrentUser() user?: AuthenticatedUser,
  ): Promise<PaginatedPostsResponse> {
    return this.feedsService.findAll(query, user?.sub);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Buat postingan Feeds baru (+10 XP & +10 Poin Hadiah atomik beserta sinkronisasi Badge)',
  })
  @ApiCreatedResponse({
    description: 'Postingan berhasil diterbitkan dan gamifikasi diperbarui',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiBadRequestResponse({
    description: 'Isi postingan atau URL gambar tidak valid',
  })
  async createPost(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreatePostDto,
  ): Promise<CreatePostResponse> {
    return this.feedsService.createPost(user.sub, body);
  }

  @Post(':id/like')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Toggle suka (like) pada postingan Feeds secara konsisten',
  })
  @ApiOkResponse({ description: 'Status suka dan jumlah likes terbaru' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiNotFoundResponse({ description: 'Postingan tidak ditemukan' })
  async toggleLike(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ToggleLikeResponse> {
    return this.feedsService.toggleLike(id, user.sub);
  }

  @Post(':id/comments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tambah komentar atau balasan bersarang pada postingan Feeds',
  })
  @ApiCreatedResponse({
    description: 'Komentar tersimpan dan commentsCount diperbarui',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiNotFoundResponse({ description: 'Postingan tidak ditemukan' })
  @ApiBadRequestResponse({
    description: 'Isi komentar atau parentId tidak valid',
  })
  async addComment(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateCommentDto,
  ): Promise<CreateCommentResponse> {
    return this.feedsService.addComment(id, user.sub, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Hapus postingan Feeds (khusus penulis asli atau Admin)',
  })
  @ApiOkResponse({ description: 'Postingan berhasil dihapus' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  @ApiForbiddenResponse({
    description: 'Tidak memiliki izin untuk menghapus postingan ini',
  })
  @ApiNotFoundResponse({ description: 'Postingan tidak ditemukan' })
  async deletePost(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DeletePostResponse> {
    return this.feedsService.deletePost(id, user);
  }
}

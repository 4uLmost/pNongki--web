import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Put,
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
import { UserRole } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateAdminUserDto } from './dto/create-admin-user.dto.js';
import { CreateBusinessClaimDto } from './dto/create-business-claim.dto.js';
import { NotificationActionDto } from './dto/notification-action.dto.js';
import { QueryAdminUsersDto } from './dto/query-admin-users.dto.js';
import { ToggleFavoriteDto } from './dto/toggle-favorite.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import {
  type BusinessClaimItem,
  type NotificationItem,
  type UserActivityResponse,
  type UserProfileResponse,
  UsersService,
} from './users.service.js';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(
    @Inject(UsersService) private readonly usersService: UsersService,
  ) {}

  @Get('profile')
  @ApiOperation({ summary: 'Ambil profil pengguna saat ini dari token JWT' })
  @ApiOkResponse({ description: 'Profil pengguna beserta tingkatan Badge XP' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async getProfile(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserProfileResponse> {
    return this.usersService.getProfile(user.sub);
  }

  @Put('profile')
  @ApiOperation({
    summary: 'Perbarui profil pengguna (nama, telepon, kampus, avatarUrl R2)',
  })
  @ApiOkResponse({ description: 'Profil berhasil diperbarui' })
  @ApiBadRequestResponse({
    description: 'Payload profil atau URL avatar tidak valid',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserProfileResponse> {
    return this.usersService.updateProfile(user.sub, dto);
  }

  @Get('activity')
  @ApiOperation({ summary: 'Riwayat aktivitas XP & kontribusi pengguna JWT' })
  @ApiOkResponse({ description: 'Statistik dan log aktivitas pengguna' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async getActivity(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserActivityResponse> {
    return this.usersService.getUserActivity(user.sub);
  }

  @Get('favorites')
  @ApiOperation({ summary: 'Daftar ID tempat favorit milik pengguna JWT' })
  @ApiOkResponse({ description: 'Daftar UUID tempat favorit' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async getFavorites(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<string[]> {
    return this.usersService.getFavorites(user.sub);
  }

  @Post('favorites')
  @ApiOperation({ summary: 'Tambah atau hapus tempat dari daftar favorit' })
  @ApiOkResponse({ description: 'Status favorit terbaru dan daftar ID favorit' })
  @ApiNotFoundResponse({ description: 'Tempat tidak ditemukan' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async toggleFavorite(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ToggleFavoriteDto,
  ): Promise<{ placeId: string; isFavorited: boolean; favorites: string[] }> {
    return this.usersService.toggleFavorite(user.sub, dto.placeId);
  }

  @Delete('favorites')
  @ApiOperation({ summary: 'Hapus seluruh daftar favorit pengguna saat ini' })
  @ApiOkResponse({ description: 'Daftar favorit berhasil dikosongkan' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async clearFavorites(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ success: boolean; favorites: string[] }> {
    return this.usersService.clearFavorites(user.sub);
  }

  @Get('notifications')
  @ApiOperation({ summary: 'Daftar notifikasi persisten pengguna JWT' })
  @ApiOkResponse({ description: 'Daftar notifikasi terurut terbaru' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async getNotifications(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<NotificationItem[]> {
    return this.usersService.getNotifications(user.sub);
  }

  @Post('notifications/read')
  @ApiOperation({ summary: 'Tandai satu, banyak, atau semua notifikasi dibaca' })
  @ApiOkResponse({ description: 'Status pembaruan notifikasi dibaca' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async markNotificationRead(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: NotificationActionDto,
  ): Promise<{ success: boolean; updatedCount: number }> {
    return this.usersService.markNotificationRead(user.sub, dto);
  }

  @Patch('notifications/:id/read')
  @ApiOperation({ summary: 'Tandai satu notifikasi sebagai sudah dibaca' })
  @ApiOkResponse({ description: 'Notifikasi ditandai sudah dibaca' })
  @ApiNotFoundResponse({ description: 'Notifikasi tidak ditemukan' })
  async markSingleNotificationRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<{ success: boolean; updatedCount: number }> {
    return this.usersService.markSingleNotificationRead(user.sub, id);
  }

  @Post('notifications/delete')
  @ApiOperation({ summary: 'Hapus satu, banyak, atau semua notifikasi' })
  @ApiOkResponse({ description: 'Notifikasi berhasil dihapus' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async deleteNotification(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: NotificationActionDto,
  ): Promise<{ success: boolean; deletedCount: number }> {
    return this.usersService.deleteNotification(user.sub, dto);
  }

  @Delete('notifications/:id')
  @ApiOperation({ summary: 'Hapus satu notifikasi pengguna' })
  @ApiOkResponse({ description: 'Notifikasi berhasil dihapus' })
  @ApiNotFoundResponse({ description: 'Notifikasi tidak ditemukan' })
  async deleteSingleNotification(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<{ success: boolean; deletedCount: number }> {
    return this.usersService.deleteSingleNotification(user.sub, id);
  }

  @Post('business-claim')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MAHASISWA, UserRole.OWNER)
  @ApiOperation({
    summary:
      'Ajukan klaim kepemilikan bisnis (MAHASISWA/OWNER) + notifikasi konfirmasi',
  })
  @ApiCreatedResponse({
    description: 'Pengajuan klaim bisnis tercatat dengan status PENDING',
  })
  @ApiForbiddenResponse({
    description: 'Peran akun tidak diizinkan mengajukan klaim bisnis',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async submitBusinessClaim(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBusinessClaimDto,
  ) {
    return this.usersService.submitBusinessClaim(user.sub, dto);
  }

  @Get('business-claims')
  @ApiOperation({ summary: 'Daftar pengajuan klaim bisnis pengguna saat ini' })
  @ApiOkResponse({ description: 'Daftar klaim bisnis terurut terbaru' })
  @ApiUnauthorizedResponse({ description: 'Token JWT tidak valid atau kosong' })
  async getBusinessClaims(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BusinessClaimItem[]> {
    return this.usersService.getBusinessClaims(user.sub);
  }

  @Delete('business-claim/:id')
  @ApiOperation({ summary: 'Batalkan / hapus pengajuan klaim bisnis milik sendiri' })
  @ApiOkResponse({ description: 'Klaim bisnis berhasil dihapus' })
  @ApiForbiddenResponse({ description: 'Tidak berhak menghapus klaim pengguna lain' })
  @ApiNotFoundResponse({ description: 'Klaim bisnis tidak ditemukan' })
  async deleteBusinessClaim(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<{ success: boolean; roleReverted: boolean }> {
    return this.usersService.deleteBusinessClaim(id, user);
  }

  @Post('revert-owner-if-no-partners')
  @ApiOperation({
    summary: 'Sinkronkan ulang peran OWNER ke MAHASISWA jika tidak ada mitra aktif',
  })
  @ApiOkResponse({ description: 'Status peran terkini pengguna' })
  async revertOwnerIfNoPartners(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ role: string; reverted: boolean }> {
    return this.usersService.verifyAndSyncOwnerRole(user.sub);
  }

  @Get('admin-list')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Daftar akun Admin & Super Admin (khusus SUPER_ADMIN)' })
  @ApiOkResponse({ description: 'Daftar akun admin dari Prisma' })
  @ApiForbiddenResponse({ description: 'Khusus peran Super Admin' })
  async getAdminList() {
    return this.usersService.getAdminUsers();
  }

  @Get('admin/users')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Daftar seluruh pengguna beserta filter pencarian, peran, dan status akun',
  })
  @ApiOkResponse({ description: 'Daftar pengguna & ringkasan jumlah per peran' })
  @ApiForbiddenResponse({ description: 'Khusus peran Admin atau Super Admin' })
  async getManagedUsers(@Query() query: QueryAdminUsersDto) {
    return this.usersService.getAllUsersForAdmin(query);
  }

  @Patch('admin/users/:id/role')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Ubah peran pengguna (ADMIN hanya non-admin; SUPER_ADMIN termasuk ADMIN)' })
  @ApiOkResponse({ description: 'Peran pengguna berhasil diperbarui' })
  @ApiForbiddenResponse({ description: 'Tidak berhak mengubah peran target ini' })
  @ApiNotFoundResponse({ description: 'Pengguna tidak ditemukan' })
  @ApiBadRequestResponse({ description: 'ID atau peran tidak valid' })
  async updateManagedUserRole(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.usersService.updateUserRole(id, dto, user);
  }

  @Patch('admin/users/:id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Tangguhkan atau aktifkan kembali status akun pengguna (isActive)' })
  @ApiOkResponse({ description: 'Status aktif pengguna berhasil diperbarui' })
  @ApiForbiddenResponse({ description: 'Tidak berhak mengubah status akun target ini' })
  @ApiNotFoundResponse({ description: 'Pengguna tidak ditemukan' })
  @ApiBadRequestResponse({ description: 'ID atau status tidak valid' })
  async updateManagedUserStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.usersService.updateUserStatus(id, dto, user);
  }

  @Post('admin')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Tambah akun Admin baru (khusus SUPER_ADMIN)' })
  @ApiCreatedResponse({ description: 'Akun admin baru berhasil dibuat' })
  @ApiForbiddenResponse({ description: 'Khusus peran Super Admin' })
  async createAdmin(@Body() dto: CreateAdminUserDto) {
    return this.usersService.createAdminUser(dto);
  }

  @Delete('admin/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Hapus akun Admin (khusus SUPER_ADMIN)' })
  @ApiOkResponse({ description: 'Akun admin berhasil dihapus' })
  @ApiForbiddenResponse({ description: 'Khusus peran Super Admin' })
  async deleteAdmin(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.usersService.deleteAdminUser(id, user.sub);
  }
}

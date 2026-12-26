import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '../common/guards/rate-limit.guard.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Registrasi akun pengguna baru' })
  @ApiResponse({
    status: 201,
    description: 'Registrasi berhasil dan pasangan token JWT dikembalikan.',
  })
  @ApiResponse({ status: 400, description: 'Data registrasi tidak valid.' })
  @ApiResponse({ status: 409, description: 'Email sudah terdaftar.' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Login dengan email dan kata sandi' })
  @ApiResponse({
    status: 200,
    description: 'Login berhasil dan pasangan token JWT dikembalikan.',
  })
  @ApiResponse({ status: 401, description: 'Email atau kata sandi salah.' })
  @ApiResponse({ status: 403, description: 'Akun dinonaktifkan.' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Perbarui Access Token menggunakan Refresh Token' })
  @ApiResponse({
    status: 200,
    description: 'Access Token dan Refresh Token baru berhasil diterbitkan.',
  })
  @ApiResponse({
    status: 401,
    description: 'Refresh token tidak valid atau telah dicabut.',
  })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Reset kata sandi berdasarkan alamat email (mode lokal/demo)' })
  @ApiResponse({
    status: 200,
    description: 'Kata sandi berhasil diperbarui dan sesi lama dicabut.',
  })
  @ApiResponse({ status: 400, description: 'Data reset kata sandi tidak valid.' })
  @ApiResponse({ status: 403, description: 'Akun dinonaktifkan.' })
  @ApiResponse({ status: 404, description: 'Email tidak terdaftar.' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Keluar dan mencabut Refresh Token sesi aktif' })
  @ApiResponse({ status: 200, description: 'Sesi berhasil dicabut.' })
  @ApiResponse({ status: 401, description: 'Token akses tidak valid.' })
  logout(@CurrentUser('sub') userId: string) {
    return this.authService.logout(userId);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Ambil profil pengguna dari token JWT aktif' })
  @ApiResponse({ status: 200, description: 'Profil pengguna aktif.' })
  @ApiResponse({ status: 401, description: 'Token akses tidak valid.' })
  getMe(@CurrentUser('sub') userId: string) {
    return this.authService.getMe(userId);
  }
}

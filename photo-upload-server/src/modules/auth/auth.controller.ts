import { Controller, Post, Get, Put, Body, Query, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** 检查手机号是否需要密码登录 */
  @Get('check-role')
  async checkRole(@Query('phone') phone: string) {
    return this.authService.checkRole(phone);
  }

  /** 统一登录 */
  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  /** 修改密码（需登录） */
  @UseGuards(JwtAuthGuard)
  @Put('password')
  async changePassword(
    @Request() req: any,
    @Body() body: { oldPassword: string; newPassword: string },
  ) {
    return this.authService.changePassword(req.user.sub, body.oldPassword, body.newPassword);
  }
}

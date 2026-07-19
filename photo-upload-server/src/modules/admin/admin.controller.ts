import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Controller('api/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ==================== 照片管理（管理员/超管均可） ====================

  @Get('photos/stats')
  @Roles('admin', 'super_admin')
  async getPhotoStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.adminService.getPhotoStats({ startDate, endDate });
  }

  @Get('photos')
  @Roles('admin', 'super_admin')
  async getAllPhotos(
    @Query() pagination: PaginationDto,
    @Query('keyword') keyword?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('userId') userId?: number,
  ) {
    return this.adminService.getAllPhotos({
      page: pagination.page ?? 1,
      pageSize: pagination.pageSize ?? 10,
      keyword,
      startDate,
      endDate,
      userId,
    });
  }

  @Get('photos/:id')
  @Roles('admin', 'super_admin')
  async getPhotoDetail(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.getPhotoDetail(id);
  }

  @Delete('photos/:id')
  @Roles('admin', 'super_admin')
  async deletePhoto(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deletePhoto(id);
  }

  // ==================== 超管：用户管理 ====================

  @Get('users')
  @Roles('super_admin')
  async getUsers(
    @Query() pagination: PaginationDto,
    @Query('keyword') keyword?: string,
    @Query('role') role?: string,
  ) {
    return this.adminService.getUsers({
      page: pagination.page ?? 1,
      pageSize: pagination.pageSize ?? 10,
      keyword,
      role,
    });
  }

  @Post('users')
  @Roles('super_admin')
  async createUser(
    @Body() dto: { name: string; phone: string; role?: string; password?: string },
  ) {
    return this.adminService.createUser(dto);
  }

  @Delete('users/:id')
  @Roles('super_admin')
  async deleteUser(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteUser(id);
  }

  // ==================== 超管：管理员管理 ====================

  @Get('admins')
  @Roles('super_admin')
  async getAdmins() {
    return this.adminService.getAdmins();
  }

  @Put('admins/:id/reset-password')
  @Roles('super_admin')
  async resetAdminPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { password: string },
  ) {
    return this.adminService.resetAdminPassword(id, dto.password);
  }
}

import { Controller, Get, UseGuards } from '@nestjs/common';
import { UploadService } from './upload.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Get('oss-token')
  @UseGuards(JwtAuthGuard)
  async getOssToken(@CurrentUser('sub') userId: number) {
    return this.uploadService.getOssToken(userId);
  }
}

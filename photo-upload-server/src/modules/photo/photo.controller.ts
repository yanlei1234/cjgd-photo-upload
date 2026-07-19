import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { PhotoService } from './photo.service';
import { CreatePhotoDto, UpdatePhotoDto } from './dto/create-photo.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Controller('api/photos')
export class PhotoController {
  constructor(private readonly photoService: PhotoService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @CurrentUser('sub') userId: number,
    @Body() dto: CreatePhotoDto,
  ) {
    return this.photoService.create(userId, dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePhotoDto,
  ) {
    return this.photoService.update(id, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findByUser(
    @CurrentUser('sub') userId: number,
    @Query() pagination: PaginationDto,
  ) {
    return this.photoService.findByUser(
      userId,
      pagination.page,
      pagination.pageSize,
    );
  }
}

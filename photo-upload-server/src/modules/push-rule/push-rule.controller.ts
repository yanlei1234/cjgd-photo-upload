import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { IsArray, ArrayNotEmpty, IsNumber, ArrayUnique, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PushRuleService } from './push-rule.service';
import { UserService } from '../user/user.service';

class CreateRuleDto {
  @IsArray()
  @ArrayNotEmpty()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  sourceUserIds: number[];

  @IsArray()
  @ArrayNotEmpty()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  targetUserIds: number[];
}

class UpdateRuleDto {
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  sourceUserIds?: number[];

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  targetUserIds?: number[];
}

@Controller('api/push-rules')
@UseGuards(JwtAuthGuard)
export class PushRuleController {
  constructor(
    private readonly ruleService: PushRuleService,
    private readonly userService: UserService,
  ) {}

  @Get('users')
  async getUsers() {
    return this.userService.findAll();
  }

  @Get()
  async findAll() {
    return this.ruleService.findAll();
  }

  @Post()
  async create(@Req() req: any, @Body() dto: CreateRuleDto) {
    return this.ruleService.create({
      ...dto,
      createdBy: req.user.sub,
    });
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRuleDto,
  ) {
    return this.ruleService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.ruleService.remove(id);
    return { success: true };
  }
}

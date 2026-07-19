import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Logger,
} from '@nestjs/common';
import { IsString, IsNotEmpty, IsArray, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { WechatService, SubscribeMessageData } from './wechat.service';
import { UserService } from '../user/user.service';

/** 模板字段值 */
class TemplateField {
  @IsString()
  @IsNotEmpty()
  value: string;
}

/** 模板数据 */
class TemplateData {
  @ValidateNested()
  @Type(() => TemplateField)
  thing1: TemplateField;

  @ValidateNested()
  @Type(() => TemplateField)
  time2: TemplateField;

  @ValidateNested()
  @Type(() => TemplateField)
  thing3: TemplateField;
}

/**
 * 订阅消息发送请求体
 */
class SendSubscribeDto {
  /** 模板数据 */
  @ValidateNested()
  @Type(() => TemplateData)
  data: TemplateData;

  /** 点击跳转页面路径（可选） */
  @IsString()
  @IsOptional()
  page?: string;

  /** 目标用户ID列表（可选），不传则发给当前用户 */
  @IsArray()
  @IsOptional()
  targetUserIds?: number[];
}

/**
 * 微信登录请求体
 */
class WechatLoginDto {
  @IsString()
  @IsNotEmpty()
  code: string;
}

@Controller('api/wechat')
export class WechatController {
  private readonly logger = new Logger(WechatController.name);

  constructor(
    private readonly wechatService: WechatService,
    private readonly userService: UserService,
  ) {}

  /**
   * 微信登录：用 wx.login 返回的 code 换取 openid
   * 如果已有手机号登录的用户，会关联 openid
   */
  @UseGuards(JwtAuthGuard)
  @Post('login')
  async wechatLogin(@Req() req: any, @Body() dto: WechatLoginDto) {
    const { openid, unionid } = await this.wechatService.code2Session(dto.code);

    // 将 openid 关联到当前已登录的用户
    const userId = req.user.sub;
    await this.userService.updateUserInfo(userId, {
      openid: openid as any,
      unionid: unionid as any,
    } as any);

    return { openid };
  }

  /**
   * 发送订阅消息（需登录）
   * 自动从当前用户获取 openid 作为接收者
   * 若传入 targetUserIds，则批量发送给指定用户
   */
  @UseGuards(JwtAuthGuard)
  @Post('subscribe/send')
  async sendSubscribe(@Req() req: any, @Body() dto: SendSubscribeDto) {
    const userId = req.user.sub;

    // 批量发送模式：推送给指定的目标用户
    if (dto.targetUserIds && dto.targetUserIds.length > 0) {
      const results: any[] = [];
      for (const targetId of dto.targetUserIds) {
        const targetUser = await this.userService.findById(targetId);
        if (!targetUser || !targetUser.openid) {
          this.logger.warn(`目标用户 ${targetId} 未关联 openid，跳过`);
          continue;
        }
        const params: SubscribeMessageData = {
          touser: targetUser.openid,
          data: dto.data,
          page: dto.page || 'pages/index/index',
          miniprogram_state: 'formal',
        };
        results.push(await this.wechatService.sendSubscribeMessage(params));
      }
      return { success: true, sent: results.length, results };
    }

    // 单体发送模式：推送给当前用户
    const user = await this.userService.findById(userId);
    if (!user || !user.openid) {
      throw new Error('请先完成微信授权登录');
    }
    const params: SubscribeMessageData = {
      touser: user.openid,
      data: dto.data,
      page: dto.page || 'pages/index/index',
      miniprogram_state: 'formal',
    };
    return this.wechatService.sendSubscribeMessage(params);
  }
}

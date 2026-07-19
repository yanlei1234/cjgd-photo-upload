import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** 微信 access_token 响应 */
interface WxAccessTokenRes {
  access_token: string;
  expires_in: number;
}

/** code2Session 响应 */
interface WxCode2SessionRes {
  openid: string;
  session_key: string;
  unionid?: string;
}

/** 订阅消息发送参数 */
export interface SubscribeMessageData {
  touser: string;       // 接收者 openid
  template_id?: string; // 模板ID（不传则用默认模板）
  page?: string;        // 点击消息跳转的页面
  data: {               // 模板数据
    thing1: { value: string };  // 检查名称
    time2: { value: string };   // 检查时间
    thing3: { value: string };  // 检查内容
  };
  miniprogram_state?: 'formal' | 'trial' | 'developer';
}

@Injectable()
export class WechatService {
  private readonly logger = new Logger(WechatService.name);

  private accessToken: string | null = null;
  private accessTokenExpiresAt = 0; // 过期时间戳（毫秒）

  constructor(private readonly configService: ConfigService) {}

  /**
   * 获取全局 access_token（自动缓存，过期自动刷新）
   */
  async getAccessToken(): Promise<string> {
    const now = Date.now();

    // 缓存有效（提前5分钟刷新）
    if (this.accessToken && now < this.accessTokenExpiresAt - 5 * 60 * 1000) {
      return this.accessToken;
    }

    const appid = this.configService.get('wechat.appid');
    const secret = this.configService.get('wechat.secret');

    if (!appid || !secret || appid === 'your_wechat_appid') {
      throw new HttpException(
        '微信小程序 AppID/Secret 未配置，请在 .env 中设置 WECHAT_APPID 和 WECHAT_SECRET',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    try {
      const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appid}&secret=${secret}`;
      const response = await fetch(url);
      const result: WxAccessTokenRes & { errcode?: number; errmsg?: string } =
        await response.json();

      if (result.errcode) {
        this.logger.error(`获取 access_token 失败: ${result.errcode} ${result.errmsg}`);
        throw new HttpException(
          `获取微信 access_token 失败: ${result.errmsg}`,
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      this.accessToken = result.access_token;
      this.accessTokenExpiresAt = now + result.expires_in * 1000;

      this.logger.log(`access_token 已刷新，有效期 ${result.expires_in}s`);
      return this.accessToken!;
    } catch (err) {
      if (err instanceof HttpException) throw err;
      this.logger.error('获取 access_token 异常:', err);
      throw new HttpException('获取微信 access_token 失败', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 通过 code 换取 openid（wx.login 第二步）
   */
  async code2Session(code: string): Promise<WxCode2SessionRes> {
    const appid = this.configService.get('wechat.appid');
    const secret = this.configService.get('wechat.secret');

    if (!appid || !secret || appid === 'your_wechat_appid') {
      this.logger.error('code2Session 失败：微信小程序 AppID/Secret 未配置');
      throw new HttpException(
        '微信小程序 AppID/Secret 未配置，请在 .env 中设置 WECHAT_APPID 和 WECHAT_SECRET',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    this.logger.log(`code2Session 请求: code=${code?.substring(0, 10)}... appid=${appid}`);

    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appid}&secret=${secret}&js_code=${code}&grant_type=authorization_code`;

    try {
      const response = await fetch(url);
      const result: WxCode2SessionRes & { errcode?: number; errmsg?: string } =
        await response.json();

      if (result.errcode) {
        this.logger.error(`code2Session 失败: ${result.errcode} ${result.errmsg}`);
        throw new HttpException(
          `微信登录失败: ${result.errmsg}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      this.logger.log(`code2Session 成功: openid=${result.openid?.substring(0, 10)}...`);
      return result;
    } catch (err) {
      if (err instanceof HttpException) throw err;
      this.logger.error('code2Session 异常:', err);
      throw new HttpException('微信登录失败', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 发送订阅消息
   */
  async sendSubscribeMessage(params: SubscribeMessageData) {
    const accessToken = await this.getAccessToken();
    const url = `https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=${accessToken}`;

    const templateId =
      params.template_id ||
      this.configService.get('wechat.subscribeTemplateId');

    const body = {
      touser: params.touser,
      template_id: templateId,
      page: params.page || '',
      data: params.data,
      miniprogram_state: params.miniprogram_state || 'formal',
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result: any = await response.json();

      if (result.errcode !== 0) {
        this.logger.error(`发送订阅消息失败: ${result.errcode} ${result.errmsg}`);
        throw new HttpException(
          `发送订阅消息失败: ${result.errmsg}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      this.logger.log(`订阅消息已发送给用户: ${params.touser}`);
      return { success: true, msgid: result.msgid };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      this.logger.error('发送订阅消息异常:', err);
      throw new HttpException('发送订阅消息失败', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}

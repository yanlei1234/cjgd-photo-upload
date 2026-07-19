import { registerAs } from '@nestjs/config';

export default registerAs('wechat', () => ({
  appid: process.env.WECHAT_APPID || '',
  secret: process.env.WECHAT_SECRET || '',
  // 模版ID：检查名称、检查时间、检查内容
  subscribeTemplateId: 'FsDcys4BxW_JaFoRjfZZBBl2IvFQzoBiCDRhJQrKoj0',
}));

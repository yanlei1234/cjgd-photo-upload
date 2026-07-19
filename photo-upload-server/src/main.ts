import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 增大请求体限制（base64 图片可能较大）
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ limit: '50mb', extended: true }));

  // 启用 CORS（允许小程序和管理后台访问）
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // 全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // 自动剔除未在 DTO 中声明的字段
      transform: true, // 自动转换类型
      forbidNonWhitelisted: false,
    }),
  );

  // 全局路由前缀
  // app.setGlobalPrefix('api');

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`🚀 服务已启动: http://localhost:${port}`);
  console.log(`📋 API 文档地址: http://localhost:${port}`);
  console.log(`\n接口列表:`);
  console.log(`  POST /api/auth/wechat-login  - 微信登录`);
  console.log(`  POST /api/auth/admin/login   - 管理员登录`);
  console.log(`  GET  /api/upload/oss-token    - 获取OSS上传凭证`);
  console.log(`  POST /api/photos              - 创建拍照记录`);
  console.log(`  GET  /api/photos              - 获取我的拍照记录`);
  console.log(`  GET  /api/admin/photos        - 管理端-所有记录`);
  console.log(`  GET  /api/admin/photos/:id    - 管理端-记录详情`);
  console.log(`  DEL  /api/admin/photos/:id    - 管理端-删除记录`);
  console.log(`  POST /api/wechat/login        - 微信登录（关联openid）`);
  console.log(`  POST /api/wechat/subscribe/send - 发送订阅消息`);
}

bootstrap();

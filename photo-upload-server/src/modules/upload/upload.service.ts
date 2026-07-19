import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as path from 'path';

@Injectable()
export class UploadService {
  constructor(private configService: ConfigService) {}

  /**
   * 获取 OSS 直传凭证
   * 使用阿里云 STS 临时凭证方式
   */
  async getOssToken(userId: number) {
    const ossConfig = this.configService.get('oss');

    // 生成上传路径: photos/年/月/日/uuid.扩展名
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const uuid = crypto.randomUUID();
    const uploadPath = `photos/${year}/${month}/${day}/${userId}/${uuid}`;

    // 如果没有配置 OSS，返回开发模式模拟凭证
    if (
      !ossConfig.accessKeyId ||
      ossConfig.accessKeyId === 'your_oss_access_key_id'
    ) {
      console.warn('[DEV MODE] OSS 未配置，返回模拟上传凭证');
      return {
        accessKeyId: 'mock_ak',
        accessKeySecret: 'mock_sk',
        securityToken: 'mock_sts_token',
        region: ossConfig.region,
        bucket: ossConfig.bucket,
        endpoint: ossConfig.endpoint,
        uploadPath: `${uploadPath}.jpg`,
        expiration: new Date(Date.now() + 3600000).toISOString(),
        policy: '',
        signature: '',
        devMode: true,
      };
    }

    // 正式环境：使用 STS 服务获取临时凭证
    // 这里使用简单的签名方式，生产环境建议使用 STS RAM 角色
    const expiration = new Date(Date.now() + 3600000).toISOString();
    const policyText = JSON.stringify({
      Version: '1',
      Statement: [
        {
          Effect: 'Allow',
          Action: ['oss:PutObject'],
          Resource: [
            `acs:oss:*:*:${ossConfig.bucket}/${uploadPath}*`,
          ],
        },
      ],
    });

    const policy = Buffer.from(policyText).toString('base64');
    const signature = crypto
      .createHmac('sha1', ossConfig.accessKeySecret)
      .update(policy)
      .digest('base64');

    return {
      accessKeyId: ossConfig.accessKeyId,
      accessKeySecret: ossConfig.accessKeySecret,
      securityToken: '',
      region: ossConfig.region,
      bucket: ossConfig.bucket,
      endpoint: ossConfig.endpoint,
      uploadPath: `${uploadPath}.jpg`,
      expiration,
      policy,
      signature,
    };
  }

  /**
   * 构建完整的 OSS URL
   */
  getOssUrl(objectKey: string): string {
    const ossConfig = this.configService.get('oss');
    const cdnDomain = ossConfig.cdnDomain;
    const endpoint = ossConfig.endpoint;

    if (cdnDomain) {
      return `https://${cdnDomain}/${objectKey}`;
    }
    return `https://${ossConfig.bucket}.${endpoint.replace('https://', '')}/${objectKey}`;
  }
}

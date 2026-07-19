import { registerAs } from '@nestjs/config';

export default registerAs('oss', () => ({
  region: process.env.OSS_REGION || 'oss-cn-shanghai',
  bucket: process.env.OSS_BUCKET || 'photo-upload-bucket',
  accessKeyId: process.env.OSS_ACCESS_KEY_ID,
  accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
  roleArn: process.env.OSS_ROLE_ARN,
  endpoint: process.env.OSS_ENDPOINT,
  cdnDomain: process.env.OSS_CDN_DOMAIN || '',
}));

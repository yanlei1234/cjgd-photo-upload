import { get } from './request';

/**
 * 获取 OSS 上传凭证
 */
export const getOssToken = () => {
  return get('/api/upload/oss-token');
};

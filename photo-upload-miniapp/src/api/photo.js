import { get, post, put } from './request';

/**
 * 创建拍照记录（步骤2保存时调用）
 */
export const createPhoto = (data) => {
  return post('/api/photos', data);
};

/**
 * 更新拍照记录（步骤3完成时调用）
 */
export const updatePhoto = (id, data) => {
  return put(`/api/photos/${id}`, data);
};

/**
 * 获取我的拍照记录
 */
export const getMyPhotos = (page = 1, pageSize = 10) => {
  return get('/api/photos', { page, pageSize });
};

import { get, post, del, put } from './request';

/**
 * 按人员维度统计照片数量
 */
export const getPhotoStats = (params = {}) => {
  return get('/api/admin/photos/stats', params);
};

/**
 * 获取所有图片（管理员用，支持 userId 筛选）
 */
export const getAllPhotos = (params = {}) => {
  return get('/api/admin/photos', params);
};

/**
 * 获取图片详情（管理员用）
 */
export const getPhotoDetail = (id) => {
  return get(`/api/admin/photos/${id}`);
};

/**
 * 删除图片（管理员用）
 */
export const deletePhoto = (id) => {
  return del(`/api/admin/photos/${id}`);
};

/**
 * 获取所有用户（超管用，支持 role 筛选）
 */
export const getUsers = (params = {}) => {
  return get('/api/admin/users', params);
};

/**
 * 创建用户（超管用，role 可选 'user'/'admin'）
 */
export const createUser = (data) => {
  return post('/api/admin/users', data);
};

/**
 * 删除用户（超管用）
 */
export const deleteUser = (id) => {
  return del(`/api/admin/users/${id}`);
};

/**
 * 获取所有管理员（超管用）
 */
export const getAdmins = () => {
  return get('/api/admin/admins');
};

/**
 * 重置管理员密码（超管用）
 */
export const resetAdminPassword = (id, password) => {
  return put(`/api/admin/admins/${id}/reset-password`, { password });
};

// ====== 推送规则 API ======

/** 获取所有用户（供推送规则选择） */
export const getRuleUsers = () => {
  return get('/api/push-rules/users');
};

/** 获取所有推送规则 */
export const getPushRules = () => {
  return get('/api/push-rules');
};

/** 创建推送规则 */
export const createPushRule = (data) => {
  return post('/api/push-rules', data);
};

/** 更新推送规则 */
export const updatePushRule = (id, data) => {
  return put(`/api/push-rules/${id}`, data);
};

/** 删除推送规则 */
export const removePushRule = (id) => {
  return del(`/api/push-rules/${id}`);
};

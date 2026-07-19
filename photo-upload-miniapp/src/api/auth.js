import { post, get, put } from './request';

/** 检查手机号角色（是否需要密码） */
export const checkRole = (phone) => {
  return get('/api/auth/check-role', { phone });
};

/** 统一登录 */
export const login = (phone, password) => {
  const data = { phone };
  if (password) data.password = password;
  return post('/api/auth/login', data);
};

/** 修改密码 */
export const changePassword = (oldPassword, newPassword) => {
  return put('/api/auth/password', { oldPassword, newPassword });
};

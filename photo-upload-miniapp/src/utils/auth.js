import { login as loginApi } from '../api/auth';

/**
 * 检查登录状态
 */
export const isLoggedIn = () => {
  const token = uni.getStorageSync('token');
  return !!token;
};

/**
 * 获取当前用户角色
 */
export const getUserRole = () => {
  const userInfo = getUserInfo();
  return userInfo?.role || 'user';
};

/**
 * 是否超管
 */
export const isSuperAdmin = () => getUserRole() === 'super_admin';

/**
 * 是否管理员（超管或普通管理员）
 */
export const isAdmin = () => {
  const role = getUserRole();
  return role === 'super_admin' || role === 'admin';
};

/**
 * 统一登录
 * @param {string} phone - 手机号
 * @param {string} [password] - 密码（管理员必传）
 */
export const login = async (phone, password) => {
  try {
    const result = await loginApi(phone, password);
    uni.setStorageSync('token', result.token);
    uni.setStorageSync('userInfo', JSON.stringify(result.userInfo));
    return result;
  } catch (err) {
    uni.showToast({ title: err.message || '登录失败', icon: 'none' });
    throw err;
  }
};

/**
 * 获取用户信息
 */
export const getUserInfo = () => {
  const userInfo = uni.getStorageSync('userInfo');
  if (userInfo) {
    try {
      return JSON.parse(userInfo);
    } catch {
      return null;
    }
  }
  return null;
};

/**
 * 退出登录
 */
export const logout = () => {
  uni.removeStorageSync('token');
  uni.removeStorageSync('userInfo');
};

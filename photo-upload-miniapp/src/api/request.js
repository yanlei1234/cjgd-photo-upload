// API 基础配置
const BASE_URL = 'https://cjgd.top';
// const BASE_URL = 'http://8.137.158.98';

/**
 * 统一请求封装
 */
const request = async (options) => {
  const { url, method = 'GET', data = {}, header = {} } = options;

  const token = uni.getStorageSync('token');

  const headers = {
    'Content-Type': 'application/json',
    ...header,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const silent = options.silent === true;

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${url}`,
      method,
      data,
      header: headers,
      success: (res) => {
        const { statusCode, data: resData } = res;

        if (statusCode === 200 || statusCode === 201) {
          if (resData.code == 0) {
            resolve(resData.data);
          } else {
            if (!silent) {
              uni.showToast({
                title: resData.message || '请求失败',
                icon: 'none',
              });
            }
            reject(resData);
          }
        } else if (statusCode === 401) {
          uni.removeStorageSync('token');
          uni.removeStorageSync('userInfo');
          if (!silent) {
            uni.showToast({
              title: '登录已过期，请重新登录',
              icon: 'none',
            });
          }
          reject(resData);
        } else {
          if (!silent) {
            uni.showToast({
              title: resData.message || `请求失败(${statusCode})`,
              icon: 'none',
            });
          }
          reject(resData);
        }
      },
      fail: (err) => {
        console.error('[API] 请求失败:', JSON.stringify(err));
        if (!silent) {
          uni.showToast({
            title: '网络请求失败: ' + (err.errMsg || '未知错误'),
            icon: 'none',
            duration: 3000,
          });
        }
        reject(err);
      },
    });
  });
};

export default request;

export const get = (url, params = {}) => {
  const queryString = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&');

  const fullUrl = queryString ? `${url}?${queryString}` : url;
  return request({ url: fullUrl, method: 'GET' });
};

export const post = (url, data = {}) => {
  return request({ url, method: 'POST', data });
};

/** 静默 POST：失败不弹 toast */
export const silentPost = (url, data = {}) => {
  return request({ url, method: 'POST', data, silent: true });
};

export const del = (url, data = {}) => {
  return request({ url, method: 'DELETE', data });
};

export const put = (url, data = {}) => {
  return request({ url, method: 'PUT', data });
};

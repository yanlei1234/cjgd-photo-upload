/**
 * 图片压缩工具
 * 用于在小程序端压缩拍照后的图片，减少上传流量
 */

const COMPRESS_CONFIG = {
  quality: 70,      // 压缩质量 0-100
  thumbQuality: 50,  // 缩略图质量
  maxSize: 1280,     // 缩略图最大尺寸
};

/**
 * 压缩图片（不依赖 getImageInfo，避免路径兼容问题）
 * @param {string} filePath - 图片临时路径
 * @returns {Promise<{path: string}>}
 */
export const compressImage = (filePath) => {
  return new Promise((resolve) => {
    uni.compressImage({
      src: filePath,
      quality: COMPRESS_CONFIG.quality,
      success: (res) => {
        resolve({ path: res.tempFilePath });
      },
      fail: () => {
        // 压缩失败直接返回原图
        console.warn('压缩失败，使用原图');
        resolve({ path: filePath });
      },
    });
  });
};

/**
 * 生成缩略图
 * @param {string} filePath - 图片路径
 * @returns {Promise<string>}
 */
export const generateThumbnail = (filePath) => {
  return new Promise((resolve) => {
    uni.compressImage({
      src: filePath,
      quality: COMPRESS_CONFIG.thumbQuality,
      compressedWidth: COMPRESS_CONFIG.maxSize,
      success: (res) => {
        resolve(res.tempFilePath);
      },
      fail: () => {
        // 失败返回原图
        console.warn('缩略图生成失败，使用原图');
        resolve(filePath);
      },
    });
  });
};

/**
 * 将本地图片文件转为 base64
 * @param {string} filePath - 图片本地路径
 * @returns {Promise<string>} base64 字符串
 */
export const filePathToBase64 = (filePath) => {
  return new Promise((resolve, reject) => {
    uni.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success: (res) => {
        // 返回完整的 base64 格式（data:image/jpeg;base64,xxx）
        resolve('data:image/jpeg;base64,' + res.data);
      },
      fail: (err) => {
        console.error('读取图片文件失败:', JSON.stringify(err));
        // 游客模式下 filePath 可能是模拟返回，给出友好提示
        if (err.errMsg && err.errMsg.includes('operateWXData')) {
          reject(new Error('请登录微信开发者工具或使用真机调试'));
        } else {
          reject(new Error('图片读取失败，请重试'));
        }
      },
    });
  });
};

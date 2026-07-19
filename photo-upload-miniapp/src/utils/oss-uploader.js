import { getOssToken } from '../api/upload';

/**
 * OSS 直传工具
 * 将图片直接上传到阿里云 OSS
 */

/**
 * 上传图片到 OSS
 * @param {string} filePath - 本地图片路径
 * @param {Object} options - 上传选项
 * @returns {Promise<{url: string, key: string}>}
 */
export const uploadToOss = async (filePath, options = {}) => {
  const { onProgress } = options;

  // 1. 获取上传凭证
  const ossToken = await getOssToken();

  // 2. 使用 uni.uploadFile 上传到 OSS
  return new Promise((resolve, reject) => {
    const uploadTask = uni.uploadFile({
      url: `${ossToken.endpoint}/${ossToken.uploadPath}`,
      filePath: filePath,
      name: 'file',
      formData: {
        key: ossToken.uploadPath,
        policy: ossToken.policy,
        OSSAccessKeyId: ossToken.accessKeyId,
        signature: ossToken.signature,
        success_action_status: '200',
      },
      success: (res) => {
        if (res.statusCode === 200) {
          const url = `${ossToken.endpoint}/${ossToken.uploadPath}`;
          resolve({
            url,
            key: ossToken.uploadPath,
          });
        } else {
          reject(new Error(`上传失败: ${res.statusCode}`));
        }
      },
      fail: (err) => {
        reject(err);
      },
    });

    // 监听上传进度
    if (onProgress && uploadTask) {
      uploadTask.onProgressUpdate((res) => {
        onProgress(res.progress);
      });
    }
  });
};

/**
 * 完整上传流程：压缩 → 上传原图 → 上传缩略图
 * @param {string} filePath - 原始图片路径
 * @param {Function} onProgress - 进度回调
 * @returns {Promise<{imageUrl: string, thumbnailUrl: string}>}
 */
export const fullUploadFlow = async (filePath, onProgress) => {
  try {
    // 步骤1: 压缩原图
    if (onProgress) onProgress(5);
    const { compressImage, generateThumbnail } = await import(
      './image-compress.js'
    );
    const compressed = await compressImage(filePath);

    // 步骤2: 生成缩略图
    if (onProgress) onProgress(10);
    const thumbnailPath = await generateThumbnail(compressed.path);

    // 步骤3: 上传原图
    if (onProgress) onProgress(15);
    const originalResult = await uploadToOss(compressed.path, {
      onProgress: (p) => {
        if (onProgress) onProgress(15 + p * 0.4); // 15%~55%
      },
    });

    // 步骤4: 上传缩略图
    if (onProgress) onProgress(55);
    const thumbnailResult = await uploadToOss(thumbnailPath, {
      onProgress: (p) => {
        if (onProgress) onProgress(55 + p * 0.4); // 55%~95%
      },
    });

    if (onProgress) onProgress(100);

    return {
      imageUrl: originalResult.url,
      thumbnailUrl: thumbnailResult.url,
    };
  } catch (error) {
    console.error('上传流程失败:', error);
    throw error;
  }
};

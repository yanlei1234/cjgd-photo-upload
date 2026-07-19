<script>
export default {
  globalData: {
    pendingImagePath: '', // 待上传的图片路径
  },
};
</script>

<script setup>
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app';

onLaunch(() => {
  // 检查登录状态
  const token = uni.getStorageSync('token');
});

onShow(() => {});

onHide(() => {});
</script>

<style>
/* 全局样式 */
page {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, 'Noto Sans', sans-serif;
  font-size: 28rpx;
  color: #333;
  background-color: #f5f7fa;
}

/* 重置按钮样式 */
button {
  padding: 0;
  margin: 0;
}

button::after {
  border: none;
}

/* 通用工具类 */
.text-center {
  text-align: center;
}

.text-primary {
  color: #4A90D9;
}

.mt-20 {
  margin-top: 20rpx;
}

.mb-20 {
  margin-bottom: 20rpx;
}
</style>

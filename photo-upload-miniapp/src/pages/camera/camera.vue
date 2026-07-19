<template>
  <view class="page-container">
    <!-- 相机预览区域 -->
    <camera
      v-if="showCamera"
      class="camera-view"
      device-position="back"
      flash="auto"
      @error="onCameraError"
    />

    <!-- 已拍照预览 -->
    <view class="captured-preview" v-if="capturedImage">
      <image
        class="captured-img"
        :src="capturedImage"
        mode="widthFix"
      />
    </view>

    <!-- 操作区域 -->
    <view class="camera-actions">
      <template v-if="!capturedImage">
        <!-- 拍照按钮 -->
        <view class="capture-btn" @click="takePhoto">
          <view class="capture-btn-inner"></view>
        </view>

        <!-- 相册选择 -->
        <view class="album-btn" @click="chooseFromAlbum">
          <text>相册</text>
        </view>
      </template>

      <template v-else>
        <!-- 重拍 / 使用照片 -->
        <view class="confirm-actions">
          <button class="retake-btn" @click="retake">重拍</button>
          <button class="use-btn" @click="usePhoto">使用照片</button>
        </view>
      </template>
    </view>

    <!-- 提示 -->
    <view class="tip-text">
      轻触拍照，或从相册选择
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';

const showCamera = ref(true);
const capturedImage = ref('');

const takePhoto = () => {
  const ctx = uni.createCameraContext();
  ctx.takePhoto({
    quality: 'high',
    success: (res) => {
      capturedImage.value = res.tempImagePath;
      showCamera.value = false;
    },
    fail: (err) => {
      console.error('拍照失败:', err);
      uni.showToast({ title: '拍照失败', icon: 'none' });
    },
  });
};

const chooseFromAlbum = () => {
  uni.chooseImage({
    count: 1,
    sourceType: ['album'],
    success: (res) => {
      capturedImage.value = res.tempFilePaths[0];
      showCamera.value = false;
    },
  });
};

const retake = () => {
  capturedImage.value = '';
  showCamera.value = true;
};

const usePhoto = () => {
  if (!capturedImage.value) return;

  const app = getApp();
  app.globalData.pendingImagePath = capturedImage.value;
  uni.navigateTo({
    url: '/pages/upload/upload?source=camera',
  });
};

const onCameraError = (err) => {
  console.error('相机错误:', err);
  uni.showToast({ title: '相机启动失败', icon: 'none' });
};
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #000;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.camera-view {
  width: 100%;
  height: 70vh;
}

.captured-preview {
  width: 100%;
  max-height: 70vh;
  overflow: hidden;
}

.captured-img {
  width: 100%;
}

.camera-actions {
  position: fixed;
  bottom: 120rpx;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 60rpx;
}

.capture-btn {
  width: 140rpx;
  height: 140rpx;
  border-radius: 50%;
  border: 6rpx solid #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.capture-btn-inner {
  width: 110rpx;
  height: 110rpx;
  border-radius: 50%;
  background: #ffffff;
}

.album-btn {
  color: #ffffff;
  font-size: 28rpx;
  padding: 20rpx 40rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50rpx;
}

.confirm-actions {
  display: flex;
  gap: 30rpx;
}

.retake-btn {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.4);
  border-radius: 50rpx;
  padding: 20rpx 50rpx;
  font-size: 28rpx;
}

.use-btn {
  background: #4A90D9;
  color: #ffffff;
  border: none;
  border-radius: 50rpx;
  padding: 20rpx 50rpx;
  font-size: 28rpx;
}

.tip-text {
  position: fixed;
  bottom: 40rpx;
  color: rgba(255, 255, 255, 0.5);
  font-size: 24rpx;
}
</style>

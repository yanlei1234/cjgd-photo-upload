<template>
  <view class="page-container">
    <!-- 头部区域 -->
    <view class="header-section">
      <view class="header-title">铸检维修日常记录</view>
      <view class="header-desc">拍照后自动上传，支持添加备注</view>
    </view>

    <!-- 管理员功能（超管/子管） -->
    <view class="feature-cards" v-if="isAdmin">
      <view class="card" @click="goToAllPhotos">
        <view class="card-icon">🖼️</view>
        <view class="card-title">所有记录</view>
        <view class="card-desc">查看所有用户上传的记录</view>
        <view class="card-arrow">→</view>
      </view>
      <view class="card" @click="handleSubscribe">
        <view class="card-icon">🔔</view>
        <view class="card-title">订阅通知消息</view>
        <view class="card-desc">接收检查上报的微信通知</view>
        <view class="card-arrow">→</view>
      </view>
    </view>

    <!-- 超管专属功能 -->
    <view class="feature-cards" v-if="isSuperAdminRole">
      <view class="card" @click="goToUserManage">
        <view class="card-icon">👥</view>
        <view class="card-title">用户管理</view>
        <view class="card-desc">添加/管理用户和管理员</view>
        <view class="card-arrow">→</view>
      </view>
      <view class="card" @click="goToSubscribeConfig">
        <view class="card-icon">⚙️</view>
        <view class="card-title">订阅消息配置</view>
        <view class="card-desc">管理推送模板与触发规则</view>
        <view class="card-arrow">→</view>
      </view>
    </view>

    <!-- 上传记录 - 圆形大按钮 -->
    <view class="upload-circle-wrap">
      <view class="upload-circle" @click="handleUploadRecord">
        <view class="circle-inner">
          <view class="circle-icon">📷</view>
          <view class="circle-text">上传记录</view>
          <view class="circle-tip">拍照 / 选图</view>
        </view>
      </view>
    </view>

    <!-- 普通用户未登录提示 -->
    <view class="login-hint" v-if="!isLoggedInVal && !isAdmin && !isSuperAdminRole">
      <view class="hint-card">
        <view class="hint-icon">🔒</view>
        <view class="hint-text">请先登录后使用</view>
        <view class="hint-desc">前往「我的」页面进行登录</view>
        <view class="login-btn" @click="goToLogin">去登录</view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { onShow, onHide } from '@dcloudio/uni-app';
import { isLoggedIn, getUserRole } from '../../utils/auth';
import { authorizeAndLinkOpenid } from '../../utils/subscribe-message';

const isLoggedInVal = ref(false);
const isAdmin = ref(false);
const isSuperAdminRole = ref(false);

const refreshLoginState = () => {
  isLoggedInVal.value = isLoggedIn();
  if (isLoggedInVal.value) {
    const role = getUserRole();
    isAdmin.value = role === 'super_admin' || role === 'admin';
    isSuperAdminRole.value = role === 'super_admin';
  } else {
    isAdmin.value = false;
    isSuperAdminRole.value = false;
  }
};

onMounted(() => {
  refreshLoginState();
  // 监听来自"我的"页面的登录/退出事件
  uni.$on('authChanged', refreshLoginState);
});

onShow(refreshLoginState);

onHide(() => {
  uni.$off('authChanged', refreshLoginState);
});

const handleUploadRecord = () => {
  const draft = uni.getStorageSync('upload_draft');
  if (draft) {
    uni.showModal({
      title: '提示',
      content: '检测到未提交完成的记录，是否继续？',
      confirmText: '继续',
      cancelText: '重新开始',
      success: (res) => {
        if (res.confirm) {
          uni.navigateTo({ url: '/pages/upload/upload' });
        } else {
          uni.removeStorageSync('upload_draft');
          uni.navigateTo({ url: '/pages/upload/upload' });
        }
      },
    });
  } else {
    uni.navigateTo({ url: '/pages/upload/upload' });
  }
};

const goToAllPhotos = () => {
  uni.navigateTo({ url: '/pages/admin-photos/admin-photos' });
};

const goToUserManage = () => {
  uni.navigateTo({ url: '/pages/user-manage/user-manage' });
};

const goToSubscribeConfig = () => {
  uni.navigateTo({ url: '/pages/subscribe-config/subscribe-config' });
};

const handleSubscribe = async () => {
  uni.showLoading({ title: '订阅中...', mask: true });
  const success = await authorizeAndLinkOpenid();
  uni.hideLoading();
  if (success) {
    uni.showToast({ title: '订阅成功', icon: 'success' });
  } else {
    uni.showToast({ title: '已取消订阅', icon: 'none' });
  }
};

const goToLogin = () => {
  uni.switchTab({ url: '/pages/my-photos/my-photos' });
};
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding-bottom: 40rpx;
}

.header-section {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  padding: 60rpx 40rpx 80rpx;
  text-align: center;
  border-radius: 0 0 60rpx 60rpx;
}

.header-title {
  font-size: 44rpx;
  font-weight: bold;
  color: #ffffff;
  margin-bottom: 16rpx;
}

.header-desc {
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.8);
}

/* 上传记录圆形按钮 */
.upload-circle-wrap {
  display: flex;
  justify-content: center;
  padding: 50rpx 0 30rpx;
}

.upload-circle {
  width: 300rpx;
  height: 300rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  box-shadow: 0 12rpx 40rpx rgba(74, 144, 217, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s, box-shadow 0.2s;
}

.upload-circle:active {
  transform: scale(0.93);
  box-shadow: 0 6rpx 20rpx rgba(74, 144, 217, 0.3);
}

.circle-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.circle-icon {
  font-size: 64rpx;
  margin-bottom: 10rpx;
}

.circle-text {
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
  margin-bottom: 6rpx;
}

.circle-tip {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.7);
}

/* 管理员卡片 */
.feature-cards {
  padding: 0 30rpx;
}

.card {
  display: flex;
  align-items: center;
  background: #ffffff;
  border-radius: 20rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  transition: transform 0.2s;
}

.card:active {
  transform: scale(0.98);
}

.card-icon {
  font-size: 50rpx;
  margin-right: 20rpx;
}

.card-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  flex: 1;
}

.card-desc {
  font-size: 24rpx;
  color: #999;
}

.card-arrow {
  font-size: 32rpx;
  color: #ccc;
  margin-left: 10rpx;
}

.login-hint {
  padding: 60rpx 30rpx;
}

.hint-card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 60rpx 40rpx;
  text-align: center;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.06);
}

.hint-icon {
  font-size: 80rpx;
  margin-bottom: 20rpx;
}

.hint-text {
  font-size: 30rpx;
  color: #333;
  font-weight: bold;
  margin-bottom: 10rpx;
}

.hint-desc {
  font-size: 26rpx;
  color: #999;
  margin-bottom: 40rpx;
}

.login-btn {
  display: inline-block;
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #ffffff;
  font-size: 30rpx;
  font-weight: bold;
  padding: 20rpx 80rpx;
  border-radius: 50rpx;
  box-shadow: 0 4rpx 12rpx rgba(74, 144, 217, 0.35);
}

.login-btn:active {
  opacity: 0.85;
  transform: scale(0.96);
}
</style>

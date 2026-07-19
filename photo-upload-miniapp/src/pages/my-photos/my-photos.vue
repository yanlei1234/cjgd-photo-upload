<template>
  <view class="page-container">
    <!-- 已登录：用户信息卡片 -->
    <view class="profile-card" v-if="isLogin">
      <view class="avatar-text">{{ avatarText }}</view>
      <view class="user-text">
        <text class="nickname">{{ displayName }}</text>
        <text class="phone-text">{{ roleText }}</text>
      </view>
      <view class="logout-btn" @click="handleLogout">退出登录</view>
    </view>

    <!-- 超管：修改密码 -->
    <view class="menu-card" v-if="isLogin && isSuperAdmin">
      <view class="menu-item" @click="showPwdModal = true">
        <text class="menu-label">修改密码</text>
        <text class="menu-arrow">></text>
      </view>
    </view>

    <!-- 未登录：登录表单 -->
    <view class="login-section" v-if="!isLogin">
      <view class="login-form">
        <view class="login-title">手机号登录</view>
        <view class="login-desc">
          {{ needPassword ? '请输入密码' : '请输入已注册的手机号' }}
        </view>

        <!-- 手机号输入 -->
        <input
          class="phone-input"
          type="number"
          v-model="phoneNumber"
          placeholder="请输入手机号"
          maxlength="11"
          :disabled="needPassword"
        />

        <!-- 超管密码输入 -->
        <input
          v-if="needPassword"
          class="phone-input pwd-input"
          password
          v-model="password"
          placeholder="请输入密码"
        />

        <button
          class="login-btn"
          :disabled="!canSubmit"
          @click="handleLogin"
        >
          {{ needPassword ? '密码登录' : '登录' }}
        </button>

        <view v-if="needPassword" class="switch-btn" @click="resetLogin">
          切换账号
        </view>
      </view>
    </view>

    <!-- 修改密码弹窗 -->
    <view class="modal-overlay" v-if="showPwdModal" @click="showPwdModal = false">
      <view class="modal-card" @click.stop>
        <view class="modal-title">修改密码</view>
        <input class="modal-input" password v-model="oldPwd" placeholder="请输入原密码" />
        <input class="modal-input" password v-model="newPwd" placeholder="请输入新密码（至少6位）" />
        <input class="modal-input" password v-model="confirmPwd" placeholder="请再次输入新密码" />
        <view class="modal-btns">
          <view class="modal-btn cancel" @click="showPwdModal = false">取消</view>
          <view class="modal-btn confirm" @click="handleChangePwd">确认修改</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { login, isLoggedIn, getUserInfo, logout } from '../../utils/auth';
import { checkRole, changePassword } from '../../api/auth';

const isLogin = ref(false);
const userInfo = ref(null);
const phoneNumber = ref('');
const password = ref('');
const needPassword = ref(false);

// 是否是超管
const isSuperAdmin = computed(() => {
  return userInfo.value?.role === 'super_admin';
});

// 修改密码
const showPwdModal = ref(false);
const oldPwd = ref('');
const newPwd = ref('');
const confirmPwd = ref('');

const isPhoneValid = computed(() => /^1[3-9]\d{9}$/.test(phoneNumber.value));

const canSubmit = computed(() => {
  if (needPassword.value) {
    return isPhoneValid.value && password.value.length >= 6;
  }
  return isPhoneValid.value;
});

const avatarText = computed(() => {
  if (!userInfo.value) return '?';
  const name = userInfo.value.name || userInfo.value.nickname || '用户';
  return name.charAt(0).toUpperCase();
});

const displayName = computed(() => {
  if (!userInfo.value) return '用户';
  return userInfo.value.name || userInfo.value.nickname || '用户';
});

const roleText = computed(() => {
  if (!userInfo.value) return '';
  return userInfo.value.phone || '';
});

onMounted(() => {
  isLogin.value = isLoggedIn();
  if (isLogin.value) {
    userInfo.value = getUserInfo();
  }
});

const handleLogin = async () => {
  if (!isPhoneValid.value) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' });
    return;
  }

  // 如果还没检测角色，先检测
  if (!needPassword.value) {
    uni.showLoading({ title: '检测中...' });
    try {
      const result = await checkRole(phoneNumber.value);
      uni.hideLoading();
      if (result.needsPassword) {
        needPassword.value = true;
        return;
      }
    } catch (err) {
      uni.hideLoading();
      return;
    }
  }

  // 执行登录
  uni.showLoading({ title: '登录中...' });
  try {
    const result = await login(phoneNumber.value, password.value || undefined);
    isLogin.value = true;
    userInfo.value = result.userInfo;
    uni.hideLoading();
    uni.showToast({ title: '登录成功', icon: 'success' });
    uni.$emit('authChanged');
  } catch (err) {
    uni.hideLoading();
  }
};

const resetLogin = () => {
  needPassword.value = false;
  password.value = '';
  phoneNumber.value = '';
};

const handleLogout = () => {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        logout();
        isLogin.value = false;
        userInfo.value = null;
        uni.$emit('authChanged');
      }
    },
  });
};

const handleChangePwd = async () => {
  if (!oldPwd.value) {
    uni.showToast({ title: '请输入原密码', icon: 'none' });
    return;
  }
  if (!newPwd.value || newPwd.value.length < 6) {
    uni.showToast({ title: '新密码至少6位', icon: 'none' });
    return;
  }
  if (newPwd.value !== confirmPwd.value) {
    uni.showToast({ title: '两次密码不一致', icon: 'none' });
    return;
  }

  uni.showLoading({ title: '修改中...' });
  try {
    await changePassword(oldPwd.value, newPwd.value);
    uni.hideLoading();
    uni.showToast({ title: '密码修改成功', icon: 'success' });
    showPwdModal.value = false;
    oldPwd.value = '';
    newPwd.value = '';
    confirmPwd.value = '';
  } catch (err) {
    uni.hideLoading();
  }
};
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 40rpx;
}

/* 用户信息卡片 */
.profile-card {
  display: flex;
  align-items: center;
  background: #ffffff;
  margin: 30rpx;
  padding: 30rpx;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
}

.avatar-text {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  font-weight: bold;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.user-text {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.nickname {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.phone-text {
  font-size: 24rpx;
  color: #999;
  margin-top: 6rpx;
}

.logout-btn {
  font-size: 24rpx;
  color: #e74c3c;
  padding: 10rpx 20rpx;
  border: 1rpx solid #e74c3c;
  border-radius: 10rpx;
}

/* 菜单 */
.menu-card {
  margin: 0 30rpx;
  background: #fff;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
  overflow: hidden;
}
.menu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 28rpx 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}
.menu-item:last-child {
  border-bottom: none;
}
.menu-label {
  font-size: 30rpx;
  color: #333;
}
.menu-arrow {
  font-size: 28rpx;
  color: #ccc;
}

/* 登录 */
.login-section {
  padding: 40rpx 30rpx;
}

.login-form {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 50rpx 40rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
}

.login-title {
  font-size: 38rpx;
  font-weight: bold;
  color: #333;
  text-align: center;
  margin-bottom: 12rpx;
}

.login-desc {
  font-size: 26rpx;
  color: #999;
  text-align: center;
  margin-bottom: 40rpx;
}

.phone-input {
  background: #f5f7fa;
  border-radius: 16rpx;
  padding: 28rpx 30rpx;
  font-size: 32rpx;
  color: #333;
  margin-bottom: 24rpx;
}

.phone-input::placeholder {
  color: #bbb;
}

.pwd-input {
  margin-bottom: 36rpx;
}

.login-btn {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #ffffff;
  border: none;
  border-radius: 50rpx;
  padding: 28rpx 0;
  font-size: 34rpx;
  font-weight: bold;
}

.login-btn[disabled] {
  background: #ccc;
  color: #999;
}

.switch-btn {
  text-align: center;
  margin-top: 24rpx;
  font-size: 26rpx;
  color: #4A90D9;
}

/* 修改密码弹窗 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}
.modal-card {
  width: 600rpx;
  background: #fff;
  border-radius: 20rpx;
  padding: 40rpx;
}
.modal-title {
  font-size: 34rpx;
  font-weight: bold;
  color: #333;
  text-align: center;
  margin-bottom: 30rpx;
}
.modal-input {
  background: #f5f7fa;
  border-radius: 12rpx;
  padding: 24rpx 20rpx;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 20rpx;
}
.modal-input::placeholder {
  color: #bbb;
}
.modal-btns {
  display: flex;
  gap: 20rpx;
  margin-top: 10rpx;
}
.modal-btn {
  flex: 1;
  text-align: center;
  padding: 22rpx 0;
  border-radius: 12rpx;
  font-size: 30rpx;
}
.modal-btn.cancel {
  background: #f5f5f5;
  color: #666;
}
.modal-btn.confirm {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #fff;
}
</style>

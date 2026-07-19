<template>
  <view class="page-container">
    <!-- 添加用户表单 -->
    <view class="form-section">
      <view class="section-title">添加用户</view>
      <!-- 角色选择 -->
      <view class="role-tabs">
        <view
          class="role-tab"
          :class="{ active: newUserRole === 'user' }"
          @click="newUserRole = 'user'"
        >
          <text class="role-icon">👤</text>
          <text class="role-label">普通用户</text>
        </view>
        <view
          class="role-tab"
          :class="{ active: newUserRole === 'admin' }"
          @click="newUserRole = 'admin'"
        >
          <text class="role-icon">🛡️</text>
          <text class="role-label">管理员</text>
        </view>
      </view>
      <input
        class="form-input"
        v-model="newUserName"
        placeholder="请输入用户姓名"
      />
      <input
        class="form-input"
        v-model="newUserPhone"
        type="number"
        maxlength="11"
        placeholder="请输入手机号"
      />
      <button class="submit-btn" @click="handleCreateUser" :disabled="creating">
        {{ creating ? '添加中...' : '添加用户' }}
      </button>
    </view>

    <!-- 搜索栏 -->
    <view class="search-bar">
      <input
        class="search-input"
        v-model="keyword"
        placeholder="搜索姓名/手机号..."
        @confirm="handleSearch"
      />
      <button class="search-btn" @click="handleSearch">搜索</button>
    </view>

    <!-- 角色筛选 -->
    <view class="filter-bar">
      <view
        class="filter-tab"
        :class="{ active: roleFilter === '' }"
        @click="changeFilter('')"
      >全部</view>
      <view
        class="filter-tab"
        :class="{ active: roleFilter === 'user' }"
        @click="changeFilter('user')"
      >普通用户</view>
      <view
        class="filter-tab"
        :class="{ active: roleFilter === 'admin' }"
        @click="changeFilter('admin')"
      >管理员</view>
      <view
        class="filter-tab"
        :class="{ active: roleFilter === 'super_admin' }"
        @click="changeFilter('super_admin')"
      >超管</view>
    </view>

    <!-- 用户列表 -->
    <view class="user-list" v-if="userList.length > 0">
      <view class="user-item" v-for="user in userList" :key="user.id">
        <view class="user-avatar" :class="user.role">
          {{ (user.name || '?').charAt(0) }}
        </view>
        <view class="user-info">
          <view class="user-name-row">
            <text class="user-name">{{ user.name || user.nickname || '未命名' }}</text>
            <text class="role-badge" :class="user.role">
              {{ user.role === 'admin' ? '管理员' : user.role === 'super_admin' ? '超管' : '普通用户' }}
            </text>
          </view>
          <text class="user-phone" v-if="user.phone">{{ user.phone }}</text>
        </view>
        <view class="user-actions">
          <button
            v-if="user.role !== 'super_admin'"
            class="action-btn delete-btn"
            @click="handleDeleteUser(user)"
          >删除</button>
        </view>
      </view>
    </view>

    <view class="empty-state" v-if="!loading && userList.length === 0">
      <text>暂无用户</text>
    </view>

    <!-- 加载更多 -->
    <view class="load-more" v-if="hasMore && userList.length > 0">
      <text v-if="loadingMore">加载中...</text>
      <text v-else @click="loadMore" class="load-more-text">点击加载更多</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { getUsers, createUser, deleteUser } from '../../api/admin';

const userList = ref([]);
const loading = ref(true);
const loadingMore = ref(false);
const page = ref(1);
const pageSize = 10;
const hasMore = ref(true);
const total = ref(0);
const keyword = ref('');
const roleFilter = ref('');

const newUserName = ref('');
const newUserPhone = ref('');
const newUserPassword = ref('');
const newUserRole = ref('user');
const creating = ref(false);

onMounted(() => {
  loadUsers();
});

const loadUsers = async () => {
  // 首次加载时显示 loading，加载更多时不显示
  if (page.value === 1) {
    uni.showLoading({ title: '加载中...' });
  }
  try {
    const params = { page: page.value, pageSize };
    if (keyword.value) params.keyword = keyword.value;
    if (roleFilter.value) params.role = roleFilter.value;

    const result = await getUsers(params);
    const list = result.list || [];

    if (page.value === 1) {
      userList.value = list;
    } else {
      userList.value = [...userList.value, ...list];
    }

    total.value = result.total || 0;
    hasMore.value = userList.value.length < total.value;
  } catch (error) {
    console.error('加载失败:', error);
    if (page.value === 1) {
      uni.showToast({ title: '加载失败', icon: 'none' });
    }
  } finally {
    if (page.value === 1) {
      uni.hideLoading();
    }
    loading.value = false;
    loadingMore.value = false;
  }
};

const handleSearch = () => {
  page.value = 1;
  loading.value = true;
  loadUsers();
};

const changeFilter = (role) => {
  roleFilter.value = role;
  page.value = 1;
  loading.value = true;
  loadUsers();
};

const loadMore = () => {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  page.value++;
  loadUsers();
};

const handleCreateUser = async () => {
  if (!newUserName.value.trim()) {
    uni.showToast({ title: '请输入姓名', icon: 'none' });
    return;
  }
  if (!newUserPhone.value.trim() || !/^1\d{10}$/.test(newUserPhone.value.trim())) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' });
    return;
  }
  const data = {
    name: newUserName.value.trim(),
    phone: newUserPhone.value.trim(),
    role: newUserRole.value,
  };

  creating.value = true;
  uni.showLoading({ title: '添加中...' });
  try {
    await createUser(data);
    uni.hideLoading();
    uni.showToast({ title: '添加成功', icon: 'success' });
    newUserName.value = '';
    newUserPhone.value = '';
    newUserPassword.value = '';
    newUserRole.value = 'user';
    page.value = 1;
    loading.value = true;
    loadUsers();
  } catch (error) {
    uni.hideLoading();
    uni.showToast({ title: error.message || '添加失败', icon: 'none' });
  } finally {
    creating.value = false;
  }
};

const handleDeleteUser = (user) => {
  uni.showModal({
    title: '确认删除',
    content: `确定要删除"${user.name || '该用户'}"吗？`,
    success: async (res) => {
      if (res.confirm) {
        uni.showLoading({ title: '删除中...' });
        try {
          await deleteUser(user.id);
          uni.hideLoading();
          uni.showToast({ title: '删除成功', icon: 'success' });
          userList.value = userList.value.filter((u) => u.id !== user.id);
          total.value--;
        } catch (error) {
          uni.hideLoading();
          uni.showToast({ title: error.message || '删除失败', icon: 'none' });
        }
      }
    },
  });
};
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 40rpx;
}

.form-section {
  margin: 20rpx 30rpx;
  background: #fff;
  padding: 30rpx;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}

.form-input {
  width: 100%;
  height: 88rpx;
  padding: 0 24rpx;
  border: 1rpx solid #e8e8e8;
  border-radius: 12rpx;
  font-size: 28rpx;
  line-height: 88rpx;
  margin-bottom: 20rpx;
  box-sizing: border-box;
  background: #f9f9f9;
  vertical-align: middle;
}

.role-tabs {
  display: flex;
  margin-bottom: 24rpx;
}

.role-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24rpx 0;
  border-radius: 16rpx;
  color: #888;
  background: #f5f5f5;
  margin-right: 16rpx;
  border: 2rpx solid transparent;
  transition: all 0.25s;
}

.role-tab:last-child {
  margin-right: 0;
}

.role-tab .role-icon {
  font-size: 36rpx;
  margin-bottom: 8rpx;
}

.role-tab .role-label {
  font-size: 26rpx;
}

.role-tab.active {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #fff;
  font-weight: bold;
  border-color: #357ABD;
  box-shadow: 0 4rpx 16rpx rgba(74, 144, 217, 0.35);
  transform: scale(1.02);
}

.submit-btn {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #fff;
  border: none;
  border-radius: 12rpx;
  padding: 24rpx 0;
  font-size: 28rpx;
  font-weight: bold;
}

.submit-btn[disabled] {
  opacity: 0.6;
}

.search-bar {
  display: flex;
  padding: 0 30rpx 20rpx;
}

.search-input {
  flex: 1;
  height: 80rpx;
  padding: 0 24rpx;
  background: #fff;
  border-radius: 12rpx;
  font-size: 28rpx;
  line-height: 80rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.04);
  margin-right: 16rpx;
}

.search-btn {
  background: #4A90D9;
  color: #fff;
  border: none;
  border-radius: 12rpx;
  padding: 20rpx 30rpx;
  font-size: 28rpx;
}

.filter-bar {
  display: flex;
  padding: 0 30rpx 20rpx;
}

.filter-tab {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  border-radius: 10rpx;
  font-size: 24rpx;
  color: #666;
  background: #fff;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.04);
  margin-right: 10rpx;
  transition: all 0.2s;
}

.filter-tab:last-child {
  margin-right: 0;
}

.filter-tab.active {
  background: #4A90D9;
  color: #fff;
  font-weight: bold;
}

.user-list {
  padding: 0 30rpx;
}

.user-item {
  display: flex;
  align-items: center;
  background: #fff;
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.04);
}

.user-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #4A90D9, #357ABD);
  color: #fff;
  text-align: center;
  line-height: 80rpx;
  font-size: 32rpx;
  font-weight: bold;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.user-avatar.admin {
  background: linear-gradient(135deg, #f39c12, #e67e22);
}

.user-avatar.super_admin {
  background: linear-gradient(135deg, #6c5ce7, #4834d4);
}

.user-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.user-name-row {
  display: flex;
  align-items: center;
  margin-bottom: 4rpx;
}

.user-name-row .role-badge {
  margin-left: 10rpx;
}

.user-name {
  font-size: 30rpx;
  color: #333;
  font-weight: bold;
}

.role-badge {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  font-weight: normal;
}

.role-badge.user {
  background: #e8f4fd;
  color: #4A90D9;
}

.role-badge.admin {
  background: #fef3e2;
  color: #e67e22;
}

.role-badge.super_admin {
  background: #ede5ff;
  color: #6c5ce7;
}

.user-phone {
  font-size: 24rpx;
  color: #999;
  margin-top: 2rpx;
}

.user-actions {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.action-btn {
  padding: 10rpx 20rpx;
  border-radius: 8rpx;
  font-size: 22rpx;
  border: none;
}

.delete-btn {
  background: #fee;
  color: #e74c3c;
}

.empty-state {
  text-align: center;
  padding: 100rpx 0;
  font-size: 28rpx;
  color: #999;
}

.load-more {
  text-align: center;
  padding: 30rpx;
  font-size: 26rpx;
  color: #999;
}

.load-more-text {
  color: #4A90D9;
}
</style>

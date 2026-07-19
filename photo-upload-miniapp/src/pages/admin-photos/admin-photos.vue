<template>
  <view class="page-container">
    <!-- 时间筛选 -->
    <view class="date-filter">
      <picker
        class="date-picker"
        mode="date"
        :value="startDate"
        :end="endDate || todayStr"
        @change="onStartDateChange"
      >
        <view class="date-box" :class="{ active: startDate }">
          {{ startDate || '开始日期' }}
        </view>
      </picker>
      <view class="date-sep">至</view>
      <picker
        class="date-picker"
        mode="date"
        :value="endDate"
        :start="startDate"
        :end="todayStr"
        @change="onEndDateChange"
      >
        <view class="date-box" :class="{ active: endDate }">
          {{ endDate || '结束日期' }}
        </view>
      </picker>
      <button
        v-if="startDate || endDate"
        class="clear-date-btn"
        @click="clearDate"
      >清除</button>
    </view>

    <!-- 人员统计列表 -->
    <view class="stats-list" v-if="!loading && statsList.length > 0">
      <view
        class="stats-item"
        v-for="item in statsList"
        :key="item.userId"
        @click="selectUser(item)"
      >
        <view class="stats-avatar">
          {{ (item.userName || '?').charAt(0) }}
        </view>
        <view class="stats-info">
          <view class="stats-name">{{ item.userName }}</view>
          <view class="stats-phone" v-if="item.userPhone">{{ item.userPhone }}</view>
        </view>
        <view class="stats-count">
          <text class="count-num">{{ item.count }}</text>
          <text class="count-label">条记录</text>
        </view>
        <view class="stats-arrow">▶</view>
      </view>
    </view>

    <view class="empty-state" v-if="!loading && statsList.length === 0">
      <text>暂无记录</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { getPhotoStats } from '../../api/admin';

const todayStr = ref('');

const statsList = ref([]);
const loading = ref(true);
const startDate = ref('');
const endDate = ref('');

const getDateStr = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

onMounted(() => {
  const now = new Date();
  todayStr.value = getDateStr(now);

  // 默认查询最近一个月
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
  startDate.value = getDateStr(oneMonthAgo);
  endDate.value = getDateStr(now);

  loadStats();
});

const loadStats = async () => {
  loading.value = true;
  uni.showLoading({ title: '加载中...' });
  try {
    const params = {};
    if (startDate.value) params.startDate = startDate.value;
    if (endDate.value) params.endDate = endDate.value;
    const result = await getPhotoStats(params);
    statsList.value = result.list || [];
  } catch (error) {
    console.error('加载统计失败:', error);
    uni.showToast({ title: '加载失败', icon: 'none' });
  } finally {
    uni.hideLoading();
    loading.value = false;
  }
};

const onStartDateChange = (e) => {
  startDate.value = e.detail.value;
  loadStats();
};

const onEndDateChange = (e) => {
  endDate.value = e.detail.value;
  loadStats();
};

const clearDate = () => {
  startDate.value = '';
  endDate.value = '';
  loadStats();
};

const selectUser = (user) => {
  uni.navigateTo({
    url: `/pages/user-records/user-records?userId=${user.userId}&userName=${encodeURIComponent(user.userName)}&userPhone=${encodeURIComponent(user.userPhone || '')}&startDate=${startDate.value || ''}&endDate=${endDate.value || ''}`,
  });
};
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 40rpx;
}

/* 时间筛选 */
.date-filter {
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx;
  gap: 12rpx;
}

.date-picker {
  flex: 1;
}

.date-box {
  text-align: center;
  padding: 16rpx 10rpx;
  background: #fff;
  border-radius: 12rpx;
  font-size: 26rpx;
  color: #999;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.04);
}

.date-box.active {
  color: #333;
  font-weight: bold;
}

.date-sep {
  font-size: 24rpx;
  color: #999;
  flex-shrink: 0;
}

.clear-date-btn {
  font-size: 24rpx;
  padding: 10rpx 20rpx;
  background: #f5f5f5;
  color: #666;
  border: none;
  border-radius: 8rpx;
  line-height: 1.4;
}

/* 人员统计列表 */
.stats-list {
  padding: 0 30rpx;
}

.stats-item {
  display: flex;
  align-items: center;
  background: #fff;
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.04);
}

.stats-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #4A90D9, #357ABD);
  color: #fff;
  text-align: center;
  line-height: 80rpx;
  font-size: 32rpx;
  font-weight: bold;
  flex-shrink: 0;
  margin-right: 20rpx;
}

.stats-info {
  flex: 1;
  overflow: hidden;
}

.stats-name {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stats-phone {
  font-size: 24rpx;
  color: #999;
  margin-top: 4rpx;
}

.stats-count {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  margin-right: 16rpx;
}

.count-num {
  font-size: 36rpx;
  font-weight: bold;
  color: #4A90D9;
}

.count-label {
  font-size: 20rpx;
  color: #999;
}

.stats-arrow {
  font-size: 24rpx;
  color: #ccc;
  flex-shrink: 0;
}

.empty-state {
  text-align: center;
  padding: 120rpx 0;
  font-size: 28rpx;
  color: #999;
}
</style>

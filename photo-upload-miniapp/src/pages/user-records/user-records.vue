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
    </view>

    <!-- 照片列表 -->
    <view class="photo-list" v-if="photoList.length > 0">
      <view
        class="photo-item"
        v-for="item in photoList"
        :key="item.id"
      >
        <view class="photo-main" @click="goToDetail(item)">
          <image
            class="photo-thumb"
            :src="getThumb(item)"
            mode="aspectFill"
            lazy-load
          />
          <view class="photo-info">
            <view class="photo-location" v-if="getStep1Title(item)">
              📍 {{ getStep1Title(item) }}
            </view>
            <view class="photo-remark" v-if="item.remark">
              {{ item.remark }}
            </view>
            <view class="photo-step-times" v-if="item.step2Time || item.step3Time">
              <text class="step-time" v-if="item.step2Time">开始: {{ formatShortTime(item.step2Time) }}</text>
              <text class="step-time" v-if="item.step3Time">结束: {{ formatShortTime(item.step3Time) }}</text>
            </view>

          </view>
        </view>
        <button
          v-if="isSuperAdminRole"
          class="delete-btn"
          @click.stop="handleDelete(item)"
        >删除</button>
      </view>
    </view>

    <view class="empty-state" v-if="!loading && photoList.length === 0">
      <text>暂无记录</text>
    </view>

    <view class="load-more" v-if="hasMore && photoList.length > 0">
      <text v-if="loadingMore">加载中...</text>
      <text v-else @click="loadMore" class="load-more-text">点击加载更多</text>
    </view>
    <view class="no-more" v-if="!hasMore && photoList.length > 0 && photoList.length > 3">
      没有更多了
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { getAllPhotos, deletePhoto } from '../../api/admin';
import { isSuperAdmin } from '../../utils/auth';

const getDateStr = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const todayStr = ref('');

// 页面参数
const userId = ref(0);
const userName = ref('');
const userPhone = ref('');
const startDate = ref('');
const endDate = ref('');

// 列表
const photoList = ref([]);
const loading = ref(true);
const page = ref(1);
const pageSize = 10;
const total = ref(0);
const hasMore = ref(false);
const loadingMore = ref(false);
const isSuperAdminRole = ref(false);

onMounted(() => {
  const now = new Date();
  todayStr.value = getDateStr(now);
  isSuperAdminRole.value = isSuperAdmin();

  // 读取页面参数
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const options = currentPage.$page?.options || currentPage.options || {};

  userId.value = Number(options.userId) || 0;
  // 中文等特殊字符可能未被自动解码，做 decodeURIComponent 兜底
  try {
    userName.value = decodeURIComponent(options.userName || '');
  } catch {
    userName.value = options.userName || '';
  }
  try {
    userPhone.value = decodeURIComponent(options.userPhone || '');
  } catch {
    userPhone.value = options.userPhone || '';
  }

  // 继承时间范围
  startDate.value = options.startDate || '';
  endDate.value = options.endDate || '';

  // 设置导航标题
  uni.setNavigationBarTitle({
    title: userName.value ? `${userName.value}的上传记录` : '用户记录',
  });

  loadPhotos();
});

const loadPhotos = async () => {
  loading.value = true;
  // 首次加载时显示 loading，加载更多时不显示（有页面内 loading 提示）
  if (page.value === 1) {
    uni.showLoading({ title: '加载中...' });
  }
  try {
    const params = {
      page: page.value,
      pageSize,
      userId: userId.value,
    };
    if (startDate.value) params.startDate = startDate.value;
    if (endDate.value) params.endDate = endDate.value;

    const result = await getAllPhotos(params);
    if (page.value === 1) {
      photoList.value = result.list || [];
      total.value = result.total || 0;
    } else {
      photoList.value = [...photoList.value, ...(result.list || [])];
    }
    hasMore.value = photoList.value.length < result.total;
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

const onStartDateChange = (e) => {
  startDate.value = e.detail.value;
  page.value = 1;
  loadPhotos();
};

const onEndDateChange = (e) => {
  endDate.value = e.detail.value;
  page.value = 1;
  loadPhotos();
};

const loadMore = () => {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  page.value++;
  loadPhotos();
};

const goToDetail = (item) => {
  uni.navigateTo({
    url: `/pages/photo-detail/photo-detail?id=${item.id}`,
  });
};

const handleDelete = (item) => {
  if (!isSuperAdminRole.value) return;
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这条记录吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          uni.showLoading({ title: '删除中...' });
          await deletePhoto(item.id);
          uni.hideLoading();
          uni.showToast({ title: '删除成功', icon: 'success' });
          photoList.value = photoList.value.filter((p) => p.id !== item.id);
          total.value--;
        } catch (error) {
          uni.hideLoading();
          uni.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    },
  });
};

const formatTime = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hour}:${minute}`;
};

const formatShortTime = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${month}-${day} ${hour}:${minute}`;
};

const getStep1Title = (item) => {
  try {
    const parsed = JSON.parse(item.imageUrl);
    if (parsed.step1) {
      return parsed.step1.location || parsed.step1.text || item.location || '';
    }
  } catch {}
  return item.location || '';
};

const getThumb = (item) => {
  if (item.thumbnailUrl) return item.thumbnailUrl;
  try {
    const images = JSON.parse(item.imageUrl);
    return images.step3?.thumbnail || images.step4?.thumbnail || images.step2?.thumbnail || '';
  } catch {
    return item.imageUrl || '';
  }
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

/* 照片列表 */
.photo-list {
  padding: 0 30rpx;
}

.photo-item {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 20rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.photo-main {
  display: flex;
  align-items: center;
  flex: 1;
  overflow: hidden;
}

.photo-thumb {
  width: 140rpx;
  height: 140rpx;
  border-radius: 12rpx;
  background: #f0f0f0;
  flex-shrink: 0;
}

.photo-info {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
  gap: 4rpx;
}

.photo-location {
  font-size: 26rpx;
  font-weight: bold;
  color: #333;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
  overflow: hidden;
}

.photo-remark {
  font-size: 24rpx;
  color: #666;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
  overflow: hidden;
}

.photo-time {
  font-size: 22rpx;
  color: #bbb;
}

.photo-step-times {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
}

.step-time {
  font-size: 20rpx;
  color: #4A90D9;
  background: #e8f4fd;
  padding: 2rpx 10rpx;
  border-radius: 6rpx;
}

.delete-btn {
  flex-shrink: 0;
  margin-left: 16rpx;
  padding: 10rpx 24rpx;
  font-size: 24rpx;
  color: #e74c3c;
  background: #fff;
  border: 1rpx solid #e74c3c;
  border-radius: 8rpx;
  line-height: 1.4;
}

.empty-state {
  text-align: center;
  padding: 120rpx 0;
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

.no-more {
  text-align: center;
  padding: 30rpx;
  font-size: 26rpx;
  color: #ccc;
}
</style>

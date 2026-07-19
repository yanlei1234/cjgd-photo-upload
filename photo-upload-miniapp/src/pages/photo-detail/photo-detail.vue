<template>
  <view class="page-container">
    <!-- 图片展示 - 三步骤图片 -->
    <view class="images-section">
      <view class="image-card" v-for="(img, key, index) in stepImages" :key="key">
        <view class="image-label">{{ stepLabels[index] }}</view>
        <image
          class="detail-image"
          :src="img.image"
          mode="widthFix"
          @click="previewStepImage(index)"
        />
      </view>
    </view>

    <!-- 空图片提示 -->
    <view class="empty-images" v-if="stepImageCount === 0">
      <view class="empty-icon">🖼️</view>
      <view class="empty-text">暂无图片</view>
    </view>

    <!-- 信息卡片 -->
    <view class="info-card">
      <view class="info-row">
        <text class="info-label">作业地点</text>
        <text class="info-value">{{ step1Info.location || '无' }}</text>
      </view>
      <view class="info-row">
        <text class="info-label">检修项目步骤</text>
        <text class="info-value">{{ step1Info.steps || '无' }}</text>
      </view>


      <view class="info-row" v-if="photo.remark">
        <text class="info-label">备注</text>
        <text class="info-value">{{ photo.remark }}</text>
      </view>

      <!-- 开始/结束时间 -->
      <view class="info-row" v-if="photo.step2Time">
        <text class="info-label">开始时间</text>
        <text class="info-value">{{ formatTime(photo.step2Time) }}</text>
      </view>
      <view class="info-row" v-if="photo.step3Time">
        <text class="info-label">结束时间</text>
        <text class="info-value">{{ formatTime(photo.step3Time) }}</text>
      </view>

      <view class="info-row" v-if="photo.latitude && photo.longitude">
        <text class="info-label">坐标</text>
        <text class="info-value">
          经度: {{ photo.longitude }}, 纬度: {{ photo.latitude }}
        </text>
      </view>


    </view>

    <!-- 操作按钮 -->
    <view class="action-section">
      <button
        v-if="isSuperAdminRole"
        class="action-btn danger"
        @click="handleDelete"
      >
        删除记录
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { get, del } from '../../api/request';
import { isSuperAdmin } from '../../utils/auth';

const photo = ref({
  id: 0,
  imageUrl: '',
  thumbnailUrl: '',
  remark: '',
  location: '',
  latitude: 0,
  longitude: 0,
  createdAt: '',
});

const isSuperAdminRole = ref(false);

const stepImageKeys = ['step2', 'step3'];
const stepLabels = ['能源隔离，挂牌上锁', '检修结束摘牌'];

const stepImages = computed(() => {
  const result = {};
  try {
    const parsed = JSON.parse(photo.value.imageUrl);
    // 兼容旧格式：如果存在 step4 但没有 step3，将 step4 映射为 step3（检修结束摘牌）
    if (parsed.step4 && !parsed.step3) {
      parsed.step3 = parsed.step4;
    }
    stepImageKeys.forEach((key) => {
      if (parsed[key] && parsed[key].image) {
        result[key] = parsed[key];
      }
    });
  } catch {
    // 兼容旧格式：单张图片URL
    if (photo.value.imageUrl && isValidUrl(photo.value.imageUrl)) {
      result.step2 = { image: photo.value.imageUrl };
    }
  }
  return result;
});

const step1Info = computed(() => {
  try {
    const parsed = JSON.parse(photo.value.imageUrl);
    if (parsed.step1) {
      return {
        location: parsed.step1.location || parsed.step1.text || '',
        steps: parsed.step1.steps || '',
        safetyConfirmed: parsed.step1.safetyConfirmed || '',
      };
    }
  } catch {}
  return { location: photo.value.location || '', steps: '', safetyConfirmed: '' };
});

const stepImageCount = computed(() => Object.keys(stepImages.value).length);

const isValidUrl = (str) => {
  return /^(https?:|\/|data:)/i.test(str);
};

const allImageUrls = computed(() => {
  return Object.values(stepImages.value).map((img) => img.image);
});

onMounted(() => {
  isSuperAdminRole.value = isSuperAdmin();

  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const options = currentPage.$page?.options || currentPage.options || {};

  if (options.id) {
    loadPhotoDetail(options.id);
  }
});

const loadPhotoDetail = async (id) => {
  try {
    uni.showLoading({ title: '加载中...' });
    const result = await get(`/api/admin/photos/${id}`);
    photo.value = result;
  } catch (error) {
    uni.showToast({ title: '加载失败', icon: 'none' });
  } finally {
    uni.hideLoading();
  }
};

const previewStepImage = (index) => {
  const urls = allImageUrls.value;
  if (urls.length === 0) return;
  uni.previewImage({
    urls,
    current: index,
  });
};

const handleDelete = () => {
  uni.showModal({
    title: '确认删除',
    content: `确定要删除这条记录吗？`,
    success: async (res) => {
      if (res.confirm) {
        try {
          uni.showLoading({ title: '删除中...' });
          await del(`/api/admin/photos/${photo.value.id}`);
          uni.hideLoading();
          uni.showToast({ title: '删除成功', icon: 'success' });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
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
  const second = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 40rpx;
}

.images-section {
  padding: 20rpx 30rpx;
}

.image-card {
  background: #ffffff;
  border-radius: 20rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.image-label {
  padding: 20rpx 24rpx;
  font-size: 26rpx;
  font-weight: bold;
  color: #4A90D9;
  background: #f0f7ff;
  border-bottom: 1rpx solid #e8f0fe;
}

.detail-image {
  width: 100%;
  display: block;
}

.empty-images {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 0;
}

.empty-icon {
  font-size: 80rpx;
  margin-bottom: 20rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
}

.info-card {
  margin: 30rpx;
  background: #ffffff;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.info-row {
  display: flex;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  width: 190rpx;
  font-size: 28rpx;
  color: #999;
  flex-shrink: 0;
}

.info-value {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  word-break: break-all;
}

.action-section {
  padding: 0 30rpx;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.action-btn {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #ffffff;
  border: none;
  border-radius: 50rpx;
  padding: 28rpx 0;
  font-size: 30rpx;
}

.action-btn.danger {
  background: #fff;
  color: #e74c3c;
  border: 1rpx solid #e74c3c;
}
</style>

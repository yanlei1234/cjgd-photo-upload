<template>
  <view class="page-container">
    <!-- 步骤指示器 -->
    <view class="steps-bar">
      <view
        v-for="step in 3"
        :key="step"
        class="step-item"
        :class="{
          active: currentStep >= step,
          current: currentStep === step
        }"
      >
        <view class="step-dot">{{ currentStep > step ? '✓' : step }}</view>
        <view class="step-label">{{ stepLabels[step - 1] }}</view>
        <view v-if="step < 3" class="step-line" :class="{ filled: currentStep > step }"></view>
      </view>
    </view>

    <!-- 步骤说明 -->
    <view class="step-desc">
      <text class="step-desc-title">步骤 {{ currentStep }}：{{ stepLabels[currentStep - 1] }}</text>
      <text class="step-desc-text">{{ stepDescriptions[currentStep - 1] }}</text>
    </view>

    <!-- 步骤1：检维修事项说明（三个必填项） -->
    <view class="step-content" v-if="currentStep === 1">
      <view class="form-group">
        <!-- 作业地点 -->
        <view class="form-item">
          <view class="form-label">作业地点 <text class="required">*</text></view>
          <input
            class="form-input"
            v-model="step1Location"
            placeholder="请输入作业地点"
            maxlength="50"
          />
        </view>

        <!-- 检修项目步骤 -->
        <view class="form-item">
          <view class="form-label">检修项目步骤 <text class="required">*</text></view>
          <textarea
            class="form-textarea"
            v-model="step1Steps"
            placeholder="请描述检修项目步骤"
            maxlength="200"
            :auto-height="true"
          />
        </view>

        <!-- 安全措施交底是否执行 -->
        <view class="form-item">
          <view class="form-label">安全措施交底是否执行 <text class="required">*</text></view>
          <view class="safety-options">
            <view
              class="safety-option"
              :class="{ selected: step1SafetyConfirmed === '是' }"
              @click="step1SafetyConfirmed = '是'"
            >是</view>
            <view
              class="safety-option"
              :class="{ selected: step1SafetyConfirmed === '否' }"
              @click="step1SafetyConfirmed = '否'"
            >否</view>
          </view>
        </view>
      </view>
    </view>

    <!-- 步骤2/3：上传图片 -->
    <view class="step-content" v-if="currentStep >= 2 && currentStep <= 3">
      <view class="image-upload-area" @click="handlePickImage">
        <view class="upload-placeholder" v-if="!getStepImage(currentStep).path">
          <view class="upload-icon">📷</view>
          <view class="upload-text">点击拍照或从相册选择</view>
        </view>
        <image
          v-else
          class="uploaded-img"
          :src="getStepImage(currentStep).path"
          mode="widthFix"
        />
      </view>

      <view class="re-take-btn" v-if="getStepImage(currentStep).path" @click="handlePickImage">
        重新拍摄/选择
      </view>
    </view>

    <!-- 提交进度 -->
    <view class="progress-section" v-if="submitting">
      <view class="progress-bar">
        <view class="progress-fill" :style="{ width: progress + '%' }"></view>
      </view>
      <view class="progress-text">{{ progressText }}</view>
    </view>

    <!-- 提交成功 -->
    <view class="success-section" v-if="completed">
      <view class="success-icon">✅</view>
      <view class="success-title">记录提交成功</view>
      <view class="success-desc">检维修记录已保存</view>
    </view>

    <!-- 底部按钮 -->
    <view class="action-buttons" v-if="!submitting && !completed">
      <view class="nav-buttons">
        <!-- 上一步（步骤2/3/4） -->
        <button
          v-if="currentStep >= 2"
          class="btn-prev"
          @click="handlePrev"
        >
          上一步
        </button>

        <!-- 下一步（步骤1/2） -->
        <button
          v-if="currentStep <= 2"
          class="btn-next"
          :disabled="!canProceed"
          @click="handleNext"
        >
          保存，下一步
        </button>

        <!-- 完成（步骤3） -->
        <button
          v-if="currentStep === 3"
          class="btn-finish"
          :disabled="!canProceed"
          @click="handleFinish"
        >
          完成
        </button>
      </view>

      <!-- 步骤2：暂存退出 -->
      <view class="save-exit-wrapper" v-if="currentStep === 2">
        <button
          class="btn-save-exit"
          :disabled="!canProceed"
          :loading="saving"
          @click="handleSaveAndExit"
        >
          暂时保存，并退出
        </button>
      </view>
    </view>

    <!-- 成功后返回 -->
    <view class="action-buttons" v-if="completed">
      <button class="btn-next" @click="goHome">返回首页</button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { compressImage, generateThumbnail, filePathToBase64 } from '../../utils/image-compress';
import { createPhoto, updatePhoto } from '../../api/photo';
import { isLoggedIn, getUserInfo } from '../../utils/auth';

const DRAFT_KEY = 'upload_draft';

const currentStep = ref(1);
const step1Location = ref('');
const step1Steps = ref('');
const step1SafetyConfirmed = ref('');
const step2Image = ref({ path: '', base64: '', thumbnail: '' });
const step3Image = ref({ path: '', base64: '', thumbnail: '' });
const submitting = ref(false);
const completed = ref(false);
const progress = ref(0);
const progressText = ref('');
const recordId = ref(0); // 步骤2创建记录后保存的ID
const saving = ref(false); // 步骤2保存中的状态

// 步骤时间
const step1Time = ref('');
const step2Time = ref('');
const step3Time = ref('');

const stepLabels = ['检维修事项说明', '能源隔离，挂牌上锁', '检修结束摘牌'];
const stepDescriptions = [
  '检维修作业明确检修事项步骤，划定专用检修区域，布设围挡警戒隔离无关人员，清理现场杂物，配齐应急处置物资。',
  '全面识别电、气、液各类能源并完成切断、加盲板、泄压置换，双人核对隔离点位，各隔离点独立上锁挂牌，多人作业落实每人一锁，上锁后试机确认断电断能。',
  '完工清场、清点工具，确认设备内无人无杂物，全员到场摘锁，试机验收闭环。',
];

const getStepImage = (step) => {
  const images = { 1: null, 2: step2Image, 3: step3Image };
  const img = images[step];
  if (!img) return { path: '', base64: '', thumbnail: '' };
  return img.value;
};

const canProceed = computed(() => {
  if (currentStep.value === 1) {
    return step1Location.value.trim().length > 0
      && step1Steps.value.trim().length > 0
      && step1SafetyConfirmed.value === '是';
  }
  return !!getStepImage(currentStep.value).path;
});

// 获取当前时间字符串
const getNowStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${d} ${h}:${min}:${s}`;
};

// 保存草稿到本地
const saveDraft = () => {
  const draft = {
    currentStep: currentStep.value,
    step1Location: step1Location.value,
    step1Steps: step1Steps.value,
    step1SafetyConfirmed: step1SafetyConfirmed.value,
    step1Time: step1Time.value,
    step2Image: { ...step2Image.value },
    step2Time: step2Time.value,
    step3Image: { ...step3Image.value },
    step3Time: step3Time.value,
    recordId: recordId.value,
  };
  uni.setStorageSync(DRAFT_KEY, JSON.stringify(draft));
};

// 加载本地草稿
const loadDraft = () => {
  try {
    const raw = uni.getStorageSync(DRAFT_KEY);
    if (raw) {
      const draft = JSON.parse(raw);
      currentStep.value = draft.currentStep || 1;
      step1Location.value = draft.step1Location || '';
      step1Steps.value = draft.step1Steps || '';
      step1SafetyConfirmed.value = draft.step1SafetyConfirmed || '';
      step1Time.value = draft.step1Time || '';
      step2Time.value = draft.step2Time || '';
      step3Time.value = draft.step3Time || '';
      recordId.value = draft.recordId || 0;
      if (draft.step2Image) step2Image.value = draft.step2Image;
      if (draft.step3Image) step3Image.value = draft.step3Image;
      // 如果已暂存到数据库，直接跳到步骤3
      if (recordId.value > 0) {
        currentStep.value = 3;
      }
      return true;
    }
  } catch (e) {
    console.error('加载草稿失败:', e);
  }
  return false;
};

// 清除草稿
const clearDraft = () => {
  uni.removeStorageSync(DRAFT_KEY);
};

onMounted(() => {
  if (!isLoggedIn()) {
    uni.showToast({ title: '请先登录', icon: 'none' });
    uni.switchTab({ url: '/pages/index/index' });
    return;
  }
  loadDraft();
});

// 选择图片（拍照/相册）
const handlePickImage = () => {
  uni.showActionSheet({
    itemList: ['拍照', '从相册选择'],
    success: (res) => {
      const sourceType = res.tapIndex === 0 ? ['camera'] : ['album'];
      uni.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType,
        sizeType: ['original'],
        camera: 'back',
        success: (chooseRes) => {
          const path = chooseRes.tempFiles[0].tempFilePath;
          const step = currentStep.value;
          if (step === 2) step2Image.value.path = path;
          else if (step === 3) step3Image.value.path = path;
        },
        fail: (err) => {
          if (err.errMsg.indexOf('cancel') === -1) {
            uni.showToast({ title: '获取图片失败', icon: 'none' });
          }
        },
      });
    },
  });
};

// 上一步
const handlePrev = () => {
  saveDraft();
  currentStep.value--;
};

// 下一步：保存并前进
const handleNext = async () => {
  if (!canProceed.value) return;

  // 步骤1→2：记录步骤1时间
  if (currentStep.value === 1) {
    if (step1SafetyConfirmed.value !== '是') {
      uni.showToast({ title: '请确认安全措施交底是否执行', icon: 'none' });
      return;
    }
    step1Time.value = getNowStr();
    saveDraft();
    currentStep.value++;
    return;
  }

  // 步骤2→3：压缩图片、创建数据库记录
  if (currentStep.value === 2) {
    if (saving.value) return;
    saving.value = true;

    try {
      // 处理步骤2图片
      const step2Data = await processImage(step2Image.value.path);
      step2Image.value.base64 = step2Data.base64;
      step2Image.value.thumbnail = step2Data.thumbnail;

      // 记录步骤2时间
      step2Time.value = getNowStr();

      // 将步骤1文字和步骤2图片打包
      const imagesData = JSON.stringify({
        step1: { location: step1Location.value.trim(), steps: step1Steps.value.trim(), safetyConfirmed: step1SafetyConfirmed.value },
        step2: { image: step2Image.value.base64, thumbnail: step2Image.value.thumbnail },
      });

      // 创建数据库记录
      const result = await createPhoto({
        imageUrl: imagesData,
        thumbnailUrl: step2Image.value.thumbnail,
        location: step1Location.value.trim(),
        step1Time: step1Time.value,
        step2Time: step2Time.value,
      });

      recordId.value = result.id;
      saveDraft();

      currentStep.value++;
    } catch (error) {
      console.error('保存失败:', error);
      uni.showToast({ title: '保存失败，请重试', icon: 'none' });
    } finally {
      saving.value = false;
    }
  }
};

// 步骤2：暂存退出
const handleSaveAndExit = async () => {
  if (!canProceed.value || saving.value) return;
  saving.value = true;

  try {
    // 处理步骤2图片
    const step2Data = await processImage(step2Image.value.path);
    step2Image.value.base64 = step2Data.base64;
    step2Image.value.thumbnail = step2Data.thumbnail;

    // 记录步骤2时间
    step2Time.value = getNowStr();

    // 将步骤1文字和步骤2图片打包
    const imagesData = JSON.stringify({
      step1: { location: step1Location.value.trim(), steps: step1Steps.value.trim(), safetyConfirmed: step1SafetyConfirmed.value },
      step2: { image: step2Image.value.base64, thumbnail: step2Image.value.thumbnail },
    });

    // 创建数据库记录
    const result = await createPhoto({
      imageUrl: imagesData,
      thumbnailUrl: step2Image.value.thumbnail,
      location: step1Location.value.trim(),
      step1Time: step1Time.value,
      step2Time: step2Time.value,
    });

    recordId.value = result.id;
    saveDraft(); // 保留草稿，以便首页检测到未完成的记录
    uni.showToast({ title: '已暂存', icon: 'success' });

    setTimeout(() => {
      goHome();
    }, 800);
  } catch (error) {
    console.error('暂存失败:', error);
    uni.showToast({ title: '保存失败，请重试', icon: 'none' });
  } finally {
    saving.value = false;
  }
};

// 完成
const handleFinish = async () => {
  if (!canProceed.value) return;

  uni.showModal({
    title: '确认提交',
    content: '提交后记录将保存到服务器，确认提交？',
    success: async (modalRes) => {
      if (!modalRes.confirm) return;

      submitting.value = true;
      progress.value = 0;
      progressText.value = '准备中...';

      try {
        // 处理步骤3图片
        progress.value = 40;
        progressText.value = '正在处理检修结束照片...';
        const step3Data = await processImage(step3Image.value.path);
        step3Image.value.base64 = step3Data.base64;
        step3Image.value.thumbnail = step3Data.thumbnail;

        // 记录步骤3时间
        step3Time.value = getNowStr();

        progress.value = 80;
        progressText.value = '正在保存记录...';

        // 读取当前记录的 imageUrl，追加步骤3图片
        let mergedImages = {};
        if (recordId.value) {
          // 步骤2已经创建了记录，更新即可
          const fullImagesData = JSON.stringify({
            step1: { location: step1Location.value.trim(), steps: step1Steps.value.trim(), safetyConfirmed: step1SafetyConfirmed.value },
            step2: { image: step2Image.value.base64, thumbnail: step2Image.value.thumbnail },
            step3: { image: step3Image.value.base64, thumbnail: step3Image.value.thumbnail },
          });

          await updatePhoto(recordId.value, {
            imageUrl: fullImagesData,
            thumbnailUrl: step3Image.value.thumbnail,
            step3Time: step3Time.value,
          });
        } else {
          // 兼容：如果步骤2没有创建记录（草稿恢复等场景），直接完整创建
          const fullImagesData = JSON.stringify({
            step1: { location: step1Location.value.trim(), steps: step1Steps.value.trim(), safetyConfirmed: step1SafetyConfirmed.value },
            step2: { image: step2Image.value.base64, thumbnail: step2Image.value.thumbnail },
            step3: { image: step3Image.value.base64, thumbnail: step3Image.value.thumbnail },
          });

          await createPhoto({
            imageUrl: fullImagesData,
            thumbnailUrl: step3Image.value.thumbnail,
            location: step1Location.value.trim(),
            step1Time: step1Time.value,
            step2Time: step2Time.value,
            step3Time: step3Time.value,
          });
        }

        progress.value = 100;
        submitting.value = false;
        completed.value = true;
        clearDraft();
        uni.showToast({ title: '提交成功', icon: 'success' });
      } catch (error) {
        console.error('提交失败:', error);
        submitting.value = false;
        const msg = error.message || error.errMsg || '提交失败，请重试';
        uni.showToast({ title: msg, icon: 'none', duration: 3000 });
      }
    },
  });
};

// 处理单张图片：压缩 + 转base64 + 生成缩略图
const processImage = async (filePath) => {
  const compressed = await compressImage(filePath);
  const thumbPath = await generateThumbnail(compressed.path);
  const base64 = await filePathToBase64(compressed.path);
  const thumbBase64 = await filePathToBase64(thumbPath);
  return { base64, thumbnail: thumbBase64 };
};

// 返回首页
const goHome = () => {
  uni.switchTab({ url: '/pages/index/index' });
};
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 40rpx;
}

/* 步骤指示器 */
.steps-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-around;
  padding: 30rpx 20rpx 10rpx;
  background: #ffffff;
}

.step-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  flex: 1;
  min-width: 0;
}

.step-dot {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  background: #e0e0e0;
  color: #999;
  font-size: 24rpx;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.3s;
  position: relative;
  z-index: 2;
}

.step-item.active .step-dot {
  background: #4A90D9;
  color: #fff;
}

.step-item.current .step-dot {
  background: #357ABD;
  color: #fff;
  box-shadow: 0 0 0 6rpx rgba(74, 144, 217, 0.2);
}

.step-label {
  font-size: 22rpx;
  color: #999;
  text-align: center;
  margin-top: 10rpx;
  line-height: 1.4;
  word-break: keep-all;
}

.step-item.active .step-label {
  color: #4A90D9;
}

.step-item.current .step-label {
  color: #357ABD;
  font-weight: bold;
}

.step-line {
  position: absolute;
  top: 26rpx;
  left: calc(50% + 30rpx);
  right: calc(-50% + 30rpx);
  height: 4rpx;
  background: #e0e0e0;
  border-radius: 2rpx;
  transition: all 0.3s;
  z-index: 1;
}

.step-line.filled {
  background: #4A90D9;
}

/* 步骤说明 */
.step-desc {
  background: #ffffff;
  margin: 16rpx 30rpx;
  padding: 24rpx 30rpx;
  border-radius: 16rpx;
  border-left: 6rpx solid #4A90D9;
}

.step-desc-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 10rpx;
}

.step-desc-text {
  font-size: 24rpx;
  color: #666;
  line-height: 1.6;
  display: block;
}

/* 表单 */
.step-content {
  margin: 30rpx;
}

.form-group {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.form-item {
  margin-bottom: 30rpx;
}

.form-item:last-child {
  margin-bottom: 0;
}

.form-label {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}

.required {
  color: #e74c3c;
}

.form-input {
  width: 100%;
  height: 80rpx;
  padding: 0 20rpx;
  border: 1rpx solid #e8e8e8;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
  background: #f9f9f9;
}

.form-textarea {
  width: 100%;
  min-height: 160rpx;
  padding: 20rpx;
  border: 1rpx solid #e8e8e8;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
  background: #f9f9f9;
}

.safety-options {
  display: flex;
  gap: 20rpx;
}

.safety-option {
  flex: 1;
  text-align: center;
  padding: 20rpx 0;
  border: 2rpx solid #e0e0e0;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #666;
  background: #f9f9f9;
  transition: all 0.2s;
}

.safety-option.selected {
  border-color: #4A90D9;
  color: #4A90D9;
  background: #e8f4fd;
  font-weight: bold;
}

/* 图片上传区域 */
.image-upload-area {
  background: #ffffff;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  border: 2rpx dashed #d0d0d0;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 40rpx;
  background: #fafafa;
}

.upload-icon {
  font-size: 80rpx;
  margin-bottom: 20rpx;
}

.upload-text {
  font-size: 28rpx;
  color: #999;
}

.uploaded-img {
  width: 100%;
  display: block;
}

.re-take-btn {
  text-align: center;
  margin-top: 20rpx;
  font-size: 26rpx;
  color: #4A90D9;
  padding: 16rpx 0;
}

/* 进度条 */
.progress-section {
  background: #ffffff;
  margin: 30rpx;
  padding: 40rpx;
  border-radius: 20rpx;
  text-align: center;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.progress-bar {
  width: 100%;
  height: 16rpx;
  background: #e8e8e8;
  border-radius: 8rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  border-radius: 8rpx;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 26rpx;
  color: #999;
}

/* 成功 */
.success-section {
  margin: 30rpx;
  background: #ffffff;
  border-radius: 20rpx;
  padding: 80rpx 40rpx;
  text-align: center;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.success-icon {
  font-size: 80rpx;
  margin-bottom: 20rpx;
}

.success-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #4A90D9;
  margin-bottom: 12rpx;
}

.success-desc {
  font-size: 26rpx;
  color: #999;
}

/* 按钮 */
.action-buttons {
  padding: 20rpx 30rpx 40rpx;
}

.nav-buttons {
  display: flex;
  gap: 20rpx;
}

.btn-prev {
  flex: 1;
  background: #f5f5f5;
  color: #666;
  border: none;
  border-radius: 50rpx;
  padding: 28rpx 0;
  font-size: 30rpx;
}

.btn-next {
  flex: 1;
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #ffffff;
  border: none;
  border-radius: 50rpx;
  padding: 28rpx 0;
  font-size: 30rpx;
  font-weight: bold;
}

.btn-next[disabled] {
  background: #ccc;
  color: #999;
}

.btn-finish {
  flex: 1;
  background: linear-gradient(135deg, #27ae60 0%, #1e8449 100%);
  color: #ffffff;
  border: none;
  border-radius: 50rpx;
  padding: 28rpx 0;
  font-size: 30rpx;
  font-weight: bold;
}

.btn-finish[disabled] {
  background: #ccc;
  color: #999;
}

.save-exit-wrapper {
  margin-top: 16rpx;
}

.btn-save-exit {
  width: 100%;
  background: #fff;
  color: #4A90D9;
  border: 2rpx solid #4A90D9;
  border-radius: 50rpx;
  padding: 28rpx 0;
  font-size: 30rpx;
}

.btn-save-exit[disabled] {
  border-color: #ccc;
  color: #ccc;
}
</style>

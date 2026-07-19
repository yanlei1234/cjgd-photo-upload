<template>
  <view class="page-container">
    <!-- 头部区域 -->
    <view class="header-section">
      <view class="header-title">推送规则配置</view>
      <view class="header-desc">配置消息推送的来源用户与接收管理员</view>
    </view>

    <!-- 已有规则列表 -->
    <view class="section-card" v-if="rules.length > 0">
      <view class="section-header">
        <view class="section-label">已配置规则</view>
      </view>
      <view v-for="rule in rules" :key="rule.id" class="rule-item">
        <view class="rule-info">
          <view class="rule-row">
            <text class="rule-tag source">来源</text>
            <text class="rule-names">{{ getUserNames(rule.sourceUserIds) }}</text>
          </view>
          <view class="rule-row">
            <text class="rule-tag target">通知</text>
            <text class="rule-names">{{ getUserNames(rule.targetUserIds) }}</text>
          </view>
        </view>
        <view class="rule-del" @click="handleDelete(rule)">删除</view>
      </view>
    </view>

    <!-- 新建规则 -->
    <view class="section-card">
      <view class="section-header">
        <view class="section-label">新建规则</view>
      </view>

      <!-- 来源用户 -->
      <view class="form-group">
        <text class="form-label">来源用户（提交记录的人）</text>
        <view class="selected-info" v-if="selectedSources.length > 0">
          已选 {{ selectedSources.length }} 人：{{ getUserNames(selectedSources) }}
        </view>
        <scroll-view class="user-scroll" scroll-y>
          <view
            v-for="user in users"
            :key="user.id"
            class="user-row"
            :class="{ active: selectedSources.includes(user.id) }"
            @click="toggleSource(user.id)"
          >
            <view class="checkbox" :class="{ checked: selectedSources.includes(user.id) }">
              <text v-if="selectedSources.includes(user.id)">✓</text>
            </view>
            <text class="user-name">{{ user.name || user.nickname || '用户' + user.id }}</text>
          </view>
        </scroll-view>
      </view>

      <!-- 目标管理员 -->
      <view class="form-group">
        <text class="form-label">目标管理员（接收消息的人）</text>
        <view class="selected-info" v-if="selectedTargets.length > 0">
          已选 {{ selectedTargets.length }} 人：{{ getUserNames(selectedTargets) }}
        </view>
        <scroll-view class="user-scroll" scroll-y>
          <view
            v-for="user in users"
            :key="user.id"
            class="user-row"
            :class="{ active: selectedTargets.includes(user.id) }"
            @click="toggleTarget(user.id)"
          >
            <view class="checkbox" :class="{ checked: selectedTargets.includes(user.id) }">
              <text v-if="selectedTargets.includes(user.id)">✓</text>
            </view>
            <text class="user-name">{{ user.name || user.nickname || '用户' + user.id }}</text>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="bottom-btn">
      <view class="save-btn" @click="handleSave">保存规则</view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { getRuleUsers, getPushRules, createPushRule, removePushRule } from '../../api/admin';

const users = ref([]);
const rules = ref([]);
const selectedSources = ref([]);
const selectedTargets = ref([]);

onMounted(async () => {
  await loadUsers();
  await loadRules();
});

const loadUsers = async () => {
  try {
    users.value = await getRuleUsers();
  } catch (err) {
    console.error('加载用户列表失败:', err);
  }
};

const loadRules = async () => {
  try {
    rules.value = await getPushRules();
  } catch (err) {
    console.error('加载推送规则失败:', err);
  }
};

const getUserNames = (ids) => {
  if (!ids || ids.length === 0) return '无';
  return ids
    .map((id) => {
      const u = users.value.find((u) => u.id === id);
      return u ? (u.name || u.nickname || '用户' + id) : '用户' + id;
    })
    .join('、');
};

const toggleSource = (id) => {
  const idx = selectedSources.value.indexOf(id);
  if (idx === -1) {
    selectedSources.value.push(id);
  } else {
    selectedSources.value.splice(idx, 1);
  }
};

const toggleTarget = (id) => {
  const idx = selectedTargets.value.indexOf(id);
  if (idx === -1) {
    selectedTargets.value.push(id);
  } else {
    selectedTargets.value.splice(idx, 1);
  }
};

const handleSave = async () => {
  if (selectedSources.value.length === 0) {
    uni.showToast({ title: '请选择来源用户', icon: 'none' });
    return;
  }
  if (selectedTargets.value.length === 0) {
    uni.showToast({ title: '请选择目标管理员', icon: 'none' });
    return;
  }

  try {
    await createPushRule({
      sourceUserIds: selectedSources.value,
      targetUserIds: selectedTargets.value,
    });
    uni.showToast({ title: '保存成功', icon: 'success' });
    selectedSources.value = [];
    selectedTargets.value = [];
    await loadRules();
  } catch (err) {
    console.error('保存规则失败:', err);
    uni.showToast({ title: '保存失败', icon: 'none' });
  }
};

const handleDelete = async (rule) => {
  const res = await uni.showModal({
    title: '确认删除',
    content: '确定要删除这条推送规则吗？',
  });
  if (!res.confirm) return;
  try {
    await removePushRule(rule.id);
    uni.showToast({ title: '已删除', icon: 'success' });
    await loadRules();
  } catch (err) {
    console.error('删除规则失败:', err);
    uni.showToast({ title: '删除失败', icon: 'none' });
  }
};
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding-bottom: 40rpx;
}

/* 头部 */
.header-section {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  padding: 60rpx 40rpx 60rpx;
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

/* 卡片 */
.section-card {
  margin: 30rpx 30rpx 0;
  background: #ffffff;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}
.section-header {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
}
.section-label {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
}

/* 已有规则 */
.rule-item {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}
.rule-item:last-child {
  border-bottom: none;
}
.rule-info {
  flex: 1;
  overflow: hidden;
}
.rule-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 8rpx;
}
.rule-tag {
  font-size: 22rpx;
  padding: 2rpx 12rpx;
  border-radius: 6rpx;
  margin-right: 10rpx;
  flex-shrink: 0;
  line-height: 1.6;
}
.rule-tag.source {
  background: #e6f4ff;
  color: #1677ff;
}
.rule-tag.target {
  background: #fff7e6;
  color: #fa8c16;
}
.rule-names {
  font-size: 26rpx;
  color: #666;
  line-height: 1.5;
}
.rule-del {
  font-size: 26rpx;
  color: #ff4d4f;
  padding: 10rpx 20rpx;
  flex-shrink: 0;
}

/* 表单 */
.form-group {
  margin-bottom: 30rpx;
}
.form-label {
  font-size: 28rpx;
  color: #333;
  font-weight: bold;
  display: block;
  margin-bottom: 12rpx;
}
.selected-info {
  font-size: 24rpx;
  color: #1677ff;
  background: #e6f4ff;
  padding: 12rpx 20rpx;
  border-radius: 8rpx;
  margin-bottom: 12rpx;
  word-break: break-all;
}

/* 固定高度可滚动列表 */
.user-scroll {
  height: 400rpx;
  border: 1rpx solid #eee;
  border-radius: 12rpx;
  background: #fafafa;
}
.user-row {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  border-bottom: 1rpx solid #f0f0f0;
}
.user-row:last-child {
  border-bottom: none;
}
.user-row.active {
  background: #e6f4ff;
}
.checkbox {
  width: 36rpx;
  height: 36rpx;
  border: 2rpx solid #ccc;
  border-radius: 6rpx;
  margin-right: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  flex-shrink: 0;
}
.checkbox.checked {
  background: #1677ff;
  border-color: #1677ff;
  color: #fff;
}
.user-name {
  font-size: 28rpx;
  color: #333;
}

/* 保存按钮 */
.bottom-btn {
  padding: 40rpx 30rpx;
}
.save-btn {
  text-align: center;
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  color: #ffffff;
  font-size: 32rpx;
  font-weight: bold;
  padding: 24rpx 0;
  border-radius: 50rpx;
  box-shadow: 0 8rpx 24rpx rgba(74, 144, 217, 0.35);
}
.save-btn:active {
  opacity: 0.85;
  transform: scale(0.96);
}
</style>

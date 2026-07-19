import { wechatLogin } from '@/api/subscribe';

/** 消息模板 ID */
const TEMPLATE_ID = 'FsDcys4BxW_JaFoRjfZZBBl2IvFQzoBiCDRhJQrKoj0';

/** 微信 thing 类型字段最多 20 个字符 */
const THING_MAX_LEN = 20;

/** 截断字符串到指定长度（超出部分用 … 替代） */
const truncateStr = (str, maxLen = THING_MAX_LEN) => {
  if (!str || str.length <= maxLen) return str || '';
  return str.substring(0, maxLen - 1) + '…';
};

/**
 * 仅请求订阅授权（不发送消息）
 * 微信要求 wx.requestSubscribeMessage 必须在用户点击事件中直接调用
 */
export const requestSubscribeOnly = () => {
  return new Promise((resolve) => {
    wx.requestSubscribeMessage({
      tmplIds: [TEMPLATE_ID],
      success(res) {
        resolve(res[TEMPLATE_ID] === 'accept');
      },
      fail() {
        resolve(false);
      },
    });
  });
};

/**
 * 微信授权并关联 openid
 * 管理员点击「订阅通知消息」按钮时调用
 * 1. 弹出微信授权弹窗
 * 2. 用户同意后 wx.login 获取 code
 * 3. 后端用 code 换 openid 并关联到当前用户
 */
export const authorizeAndLinkOpenid = async () => {
  try {
    const agreed = await requestSubscribeOnly();
    if (!agreed) return false;

    const loginRes = await new Promise((resolve, reject) => {
      wx.login({ success: resolve, fail: reject });
    });
    console.log('[订阅消息] wx.login 返回:', JSON.stringify(loginRes));

    if (!loginRes.code) {
      console.error('[订阅消息] wx.login 未返回 code');
      return false;
    }

    await wechatLogin(loginRes.code);
    return true;
  } catch (err) {
    console.error('[订阅消息] 授权+关联失败:', JSON.stringify(err));
    return false;
  }
};

/**
 * 测试发送订阅消息（仅前端调用，用于验证流程是否通）
 * 注意：正常推送已由后端在保存检查记录时自动触发
 */
export const testSendSubscribe = async (data) => {
  try {
    const agreed = await requestSubscribeOnly();
    if (!agreed) {
      console.log('[订阅消息] 测试：用户拒绝授权');
      return { subscribed: false, sent: false };
    }

    const loginRes = await new Promise((resolve, reject) => {
      wx.login({ success: resolve, fail: reject });
    });

    if (!loginRes.code) {
      console.error('[订阅消息] 测试：wx.login 未返回 code');
      return { subscribed: true, sent: false };
    }

    await wechatLogin(loginRes.code);

    // 通过后端发送
    const { sendSubscribeMessage } = await import('@/api/subscribe');
    const templateData = {
      thing1: { value: truncateStr(data.checkName || '测试推送') },
      time2: { value: data.checkTime || '' },
      thing3: { value: truncateStr(data.checkContent || '未知') },
    };

    await sendSubscribeMessage({ data: templateData, page: 'pages/index/index' });
    return { subscribed: true, sent: true };
  } catch (err) {
    console.error('[订阅消息] 测试发送失败:', err);
    return { subscribed: true, sent: false };
  }
};

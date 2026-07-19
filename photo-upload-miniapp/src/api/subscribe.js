import { silentPost } from './request';

/**
 * 微信登录（关联 openid）— 静默，失败不弹 toast
 * @param {string} code - wx.login 返回的 code
 */
export const wechatLogin = (code) => {
  return silentPost('/api/wechat/login', { code });
};

/**
 * 发送订阅消息 — 静默，失败不弹 toast
 * @param {object} payload
 * @param {object} payload.data           - 模板字段 { thing1: {value}, time2: {value}, thing3: {value} }
 * @param {string} [payload.page]         - 点击跳转页面
 * @param {number[]} [payload.targetUserIds] - 目标用户ID列表（不传则发给当前用户）
 */
export const sendSubscribeMessage = (payload) => {
  return silentPost('/api/wechat/subscribe/send', payload);
};

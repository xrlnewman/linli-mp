/**
 * 接口模块化封装：全部走 utils/request
 * 路径均相对后端前缀 /api（request 内部已拼 BASE_URL + /api）
 * 居民端：/...   团长端：/leader/*
 */
import request from '@/utils/request'

/* ============ 鉴权 / 用户 ============ */
export const authApi = {
  // 微信登录：小程序传 uni.login 拿到的 code 换 token（本地开发环境可用任意 code 联调）
  wechatLogin: (code) => request.post('/auth/wechat-login', { code }),
  // 当前登录用户信息
  me: () => request.get('/auth/me'),
  // 更新个人资料
  updateProfile: (d) => request.put('/auth/profile', d),
}

/* ============ 首页 ============ */
export const homeApi = {
  // 首页聚合数据
  index: () => request.get('/home'),
}

/* ============ 社区团购 ============ */
export const groupBuyApi = {
  // 团购列表
  list: (params) => request.get('/group-buys', params),
  // 团购详情
  show: (id) => request.get(`/group-buys/${id}`),
}

/* ============ 自提点 ============ */
export const pickupApi = {
  // 自提点列表
  list: (params) => request.get('/pickup-points', params),
}

/* ============ 订单 ============ */
export const orderApi = {
  // 下单预览（算价）
  preview: (d) => request.post('/orders/preview', d),
  // 创建订单
  create: (d) => request.post('/orders', d),
  // 我的订单列表
  list: (params) => request.get('/orders', params),
  // 订单详情
  show: (id) => request.get(`/orders/${id}`),
  // 取消订单
  cancel: (id) => request.post(`/orders/${id}/cancel`),
  // 支付订单
  pay: (id, d) => request.post(`/orders/${id}/pay`, d),
  // 确认收货
  confirm: (id) => request.post(`/orders/${id}/confirm`),
}

/* ============ 跑腿 ============ */
export const errandApi = {
  // 跑腿大厅（可接单列表）
  hall: (params) => request.get('/errands', params),
  // 跑腿详情
  show: (id) => request.get(`/errands/${id}`),
  // 发单预览（算价）
  preview: (d) => request.post('/errands/preview', d),
  // 发布跑腿单
  create: (d) => request.post('/errands', d),
  // 接单
  accept: (id) => request.post(`/errands/${id}/accept`),
  // 开始配送
  start: (id) => request.post(`/errands/${id}/start`),
  // 完成
  complete: (id) => request.post(`/errands/${id}/complete`),
  // 取消
  cancel: (id) => request.post(`/errands/${id}/cancel`),
  // 支付
  pay: (id, d) => request.post(`/errands/${id}/pay`, d),
  // 评价
  review: (id, d) => request.post(`/errands/${id}/review`, d),
  // 我的跑腿（t=published 我发布的 / taken 我接的）
  mine: (t) => request.get(`/errands/mine/${t}`),
}

/* ============ 搭子（一起约） ============ */
export const companionApi = {
  // 搭子列表
  list: (params) => request.get('/companions', params),
  // 搭子详情
  show: (id) => request.get(`/companions/${id}`),
  // 发起搭子
  create: (d) => request.post('/companions', d),
  // 报名加入
  join: (id) => request.post(`/companions/${id}/join`),
  // 退出
  quit: (id) => request.post(`/companions/${id}/quit`),
  // 关闭（发起人）
  close: (id) => request.post(`/companions/${id}/close`),
  // 评论
  comment: (id, d) => request.post(`/companions/${id}/comment`, d),
  // 我发起的
  myCreated: () => request.get('/companions-mine/created'),
  // 我参加的
  myJoined: () => request.get('/companions-mine/joined'),
}

/* ============ 钱包 / 积分 / 充值 ============ */
export const walletApi = {
  // 钱包概览：余额 / 积分 / 累计充值 / 累计消费（金额均为字符串）
  summary: () => request.get('/wallet'),
  // 收支明细（分页）：list[{id,type,amount,balance_after,title,source_type,created_at}]
  transactions: (p) => request.get('/wallet/transactions', p),
  // 积分明细（分页）：list[{id,change,balance_after,title,source_type,created_at}]
  points: (p) => request.get('/wallet/points', p),
  // 发起充值：{amount,channel:'wechat'|'alipay'} -> {recharge_no,pay_params}
  recharge: (d) => request.post('/wallet/recharge', d),
}

/* ============ 团长端 ============ */
export const leaderApi = {
  // 工作台数据
  dashboard: () => request.get('/leader/dashboard'),
  // 我的自提点
  pickupPoint: () => request.get('/leader/pickup-point'),
  // 我开的团
  myGroupBuys: () => request.get('/leader/group-buys'),
  // 可选的上架商品
  availableProducts: () => request.get('/leader/group-buys/available-products'),
  // 创建团购
  createGroupBuy: (d) => request.post('/leader/group-buys', d),
  // 发布团购
  publish: (id) => request.post(`/leader/group-buys/${id}/publish`),
  // 团长订单列表
  orders: (p) => request.get('/leader/orders', p),
  // 佣金统计
  commission: () => request.get('/leader/orders/commission'),
  // 核销自提
  verify: (d) => request.post('/leader/orders/verify', d),
}

// 同时默认导出，方便整体引入
export default {
  authApi,
  homeApi,
  groupBuyApi,
  pickupApi,
  orderApi,
  errandApi,
  companionApi,
  leaderApi,
}

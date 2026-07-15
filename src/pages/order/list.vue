<template>
  <view class="ord">
    <!-- 状态筛选 tab -->
    <scroll-view class="ord-tabs" scroll-x>
      <view
        v-for="t in tabs"
        :key="t.key"
        class="ord-tab"
        :class="{ 'ord-tab--on': activeTab === t.key }"
        @tap="switchTab(t.key)"
      >
        {{ t.label }}
      </view>
    </scroll-view>

    <!-- 首屏加载 -->
    <view v-if="loading && all.length === 0" class="state">
      <text class="state__emoji">⏳</text>
      <text class="state__text">加载中…</text>
    </view>

    <!-- 空态 -->
    <view v-else-if="shownList.length === 0" class="state">
      <text class="state__emoji">🧾</text>
      <text class="state__text">这里还没有订单哦</text>
    </view>

    <!-- 订单卡 -->
    <view v-else class="ord-list">
      <view
        v-for="o in shownList"
        :key="o.id"
        class="ord-card"
        @tap="openDetail(o.id)"
      >
        <!-- 卡头：订单号 + 状态 -->
        <view class="ord-card__head">
          <text class="ord-card__no">{{ o.order_no }}</text>
          <text class="ord-card__status" :style="{ color: statusColor(o.status) }">
            {{ statusText(o.status) }}
          </text>
        </view>

        <!-- 商品概要（多行小图 + 名称 + 数量） -->
        <view class="ord-goods">
          <view v-for="(it, idx) in o.items" :key="idx" class="ord-good">
            <image class="ord-good__img" :src="it.image || '/static/placeholder.png'" mode="aspectFill" />
            <view class="ord-good__mid">
              <text class="ord-good__name">{{ it.product_name }}</text>
              <text class="ord-good__spec">{{ it.spec_name }}</text>
            </view>
            <view class="ord-good__right">
              <text class="ord-good__price">¥{{ fmtPrice(it.price) }}</text>
              <text class="ord-good__qty">×{{ it.quantity }}</text>
            </view>
          </view>
        </view>

        <!-- 自提核销码 -->
        <view v-if="o.fulfillment_type === 'pickup' && o.pickup_code && showCode(o.status)" class="ord-code">
          <text class="ord-code__label">自提核销码</text>
          <text class="ord-code__val">{{ o.pickup_code }}</text>
        </view>

        <!-- 卡脚：金额 + 操作按钮 -->
        <view class="ord-card__foot">
          <view class="ord-card__amount">
            <text class="ord-card__amountLabel">实付</text>
            <text class="ord-card__amountNum">¥{{ fmtPrice(o.pay_amount) }}</text>
          </view>
          <view class="ord-card__btns" @tap.stop>
            <!-- 待付款：取消 + 去支付 -->
            <template v-if="o.status === 'pending_pay'">
              <view class="ord-btn ord-btn--plain" @tap.stop="onCancel(o)">取消</view>
              <view class="ord-btn ord-btn--primary" @tap.stop="onPay(o)">去支付</view>
            </template>
            <!-- 待收货 / 已到货：确认收货 -->
            <template v-else-if="['paid', 'delivering', 'arrived'].includes(o.status)">
              <view class="ord-btn ord-btn--primary" @tap.stop="onConfirm(o)">确认收货</view>
            </template>
            <!-- 其余状态无操作 -->
          </view>
        </view>
      </view>
    </view>

    <!-- 翻页提示（仅全部 tab 有意义） -->
    <view v-if="all.length > 0" class="loadmore">
      <text v-if="loadingMore">加载中…</text>
      <text v-else-if="page >= lastPage">— 已经到底啦 —</text>
      <text v-else>上拉加载更多</text>
    </view>
  </view>
</template>

<script>
import { orderApi } from '@/api/index'

export default {
  data() {
    return {
      // tab：value 为该 tab 包含的后端 status 集合（空数组=全部）
      tabs: [
        { key: 'all', label: '全部', statuses: [] },
        { key: 'pending_pay', label: '待付款', statuses: ['pending_pay'] },
        { key: 'receiving', label: '待收货', statuses: ['paid', 'delivering', 'arrived'] },
        { key: 'done', label: '已完成', statuses: ['picked', 'completed'] },
        { key: 'cancelled', label: '已取消', statuses: ['cancelled', 'refunded'] },
      ],
      activeTab: 'all',
      all: [], // 全量订单（按 id 倒序，含所有状态）
      page: 1,
      perPage: 10,
      lastPage: 1,
      loading: false,
      loadingMore: false,
    }
  },

  computed: {
    // 当前 tab 的 status 集合
    curStatuses() {
      const t = this.tabs.find((x) => x.key === this.activeTab)
      return t ? t.statuses : []
    },
    // 按 tab 过滤后的展示列表
    shownList() {
      if (this.curStatuses.length === 0) return this.all
      return this.all.filter((o) => this.curStatuses.includes(o.status))
    },
  },

  // 每次进入页面都刷新（下单/支付后回来要看到最新）
  onShow() {
    this.loadFirst()
  },

  onPullDownRefresh() {
    this.loadFirst().finally(() => uni.stopPullDownRefresh())
  },

  onReachBottom() {
    this.loadMore()
  },

  methods: {
    // 拉全量（不带 status，前端按 tab 过滤），第一页
    async loadFirst() {
      this.loading = true
      try {
        const data = await orderApi.list({ page: 1, per_page: this.perPage })
        this.all = data.list || []
        this.page = data.page || 1
        this.lastPage = data.last_page || 1
      } catch (e) {
        this.all = []
      } finally {
        this.loading = false
      }
    },

    async loadMore() {
      if (this.loadingMore || this.loading) return
      if (this.page >= this.lastPage) return
      this.loadingMore = true
      try {
        const next = this.page + 1
        const data = await orderApi.list({ page: next, per_page: this.perPage })
        this.all = this.all.concat(data.list || [])
        this.page = data.page || next
        this.lastPage = data.last_page || this.lastPage
      } catch (e) {
        // 失败不动 page
      } finally {
        this.loadingMore = false
      }
    },

    switchTab(key) {
      this.activeTab = key
    },

    // 去支付：先选支付方式，再按方式付款
    // - balance：余额支付，当场成功（buyer1 余额够 → 翻「待收货」+ 核销码）
    // - wechat/alipay：本地未开通会被后端拒(40006)，request 自动 toast「微信支付未开启」，
    //   这里 try/catch 兜底不崩；若返回 pay_params 则提示去微信内完成（占位）
    onPay(o) {
      const methods = [
        { label: '余额支付', value: 'balance' },
        { label: '微信支付', value: 'wechat' },
        { label: '支付宝', value: 'alipay' },
      ]
      uni.showActionSheet({
        itemList: methods.map((m) => m.label),
        success: async (res) => {
          const pay_method = methods[res.tapIndex].value
          // 余额支付二次确认，避免误扣
          if (pay_method === 'balance') {
            const ok = await this.confirmModal('确认支付', `实付 ¥${this.fmtPrice(o.pay_amount)}，使用余额支付？`)
            if (!ok) return
          }
          await this.doPay(o, pay_method)
        },
      })
    },

    // 调用支付接口并处理结果
    async doPay(o, pay_method) {
      try {
        const data = await orderApi.pay(o.id, { pay_method })
        if (data && data.paid) {
          // 余额支付成功：翻「待收货」+ 自提核销码，刷新列表
          uni.showToast({ title: '支付成功', icon: 'success' })
        } else if (data && data.pay_params) {
          // 微信/支付宝：拿到下单参数，占位提示（真机走 uni.requestPayment(data.pay_params)）
          // uni.requestPayment({ ...data.pay_params, success(){...}, fail(){...} })
          uni.showToast({ title: '请在微信内完成支付', icon: 'none' })
        }
        this.loadFirst()
      } catch (e) {
        // 微信/支付宝本地未开通 → 后端 40006，request 已 toast「微信支付未开启」，兜底不崩
      }
    },

    // 取消订单（仅待付款）
    async onCancel(o) {
      const ok = await this.confirmModal('取消订单', '确定要取消这笔订单吗？')
      if (!ok) return
      try {
        await orderApi.cancel(o.id)
        uni.showToast({ title: '已取消', icon: 'success' })
        this.loadFirst()
      } catch (e) {
        // request 已 toast
      }
    },

    // 确认收货 / 自提完成
    async onConfirm(o) {
      const ok = await this.confirmModal('确认收货', '确认已收到货品？')
      if (!ok) return
      try {
        await orderApi.confirm(o.id)
        uni.showToast({ title: '已确认', icon: 'success' })
        this.loadFirst()
      } catch (e) {
        // request 已 toast
      }
    },

    // 点卡：弹订单详情（可选增强）
    async openDetail(id) {
      try {
        const d = await orderApi.show(id)
        const lines = [
          `订单号：${d.order_no}`,
          `状态：${this.statusText(d.status)}`,
          `取货：${d.fulfillment_type === 'pickup' ? '到点自提' : '送货上门'}`,
          `商品：¥${this.fmtPrice(d.goods_amount)}`,
          `运费：¥${this.fmtPrice(d.delivery_fee)}`,
          `实付：¥${this.fmtPrice(d.pay_amount)}`,
        ]
        if (d.fulfillment_type === 'pickup' && d.pickup_code) {
          lines.push(`核销码：${d.pickup_code}`)
        }
        if (d.remark) lines.push(`备注：${d.remark}`)
        uni.showModal({
          title: '订单详情',
          content: lines.join('\n'),
          showCancel: false,
          confirmText: '知道了',
          confirmColor: '#ff7a45',
        })
      } catch (e) {
        // request 已 toast
      }
    },

    confirmModal(title, content) {
      return new Promise((resolve) => {
        uni.showModal({
          title,
          content,
          confirmColor: '#ff7a45',
          success: (res) => resolve(!!res.confirm),
          fail: () => resolve(false),
        })
      })
    },

    // 状态中文文案
    statusText(s) {
      const map = {
        pending_pay: '待付款',
        paid: '待收货',
        delivering: '配送中',
        arrived: '待自提',
        picked: '已完成',
        completed: '已完成',
        cancelled: '已取消',
        refunded: '已退款',
      }
      return map[s] || s
    },
    // 状态色：待付款橙、流转中绿、完成灰、取消/退款灰红
    statusColor(s) {
      if (s === 'pending_pay') return '#ff7a45'
      if (['paid', 'delivering', 'arrived'].includes(s)) return '#52b788'
      if (['picked', 'completed'].includes(s)) return '#8a8a8a'
      return '#b0b0b0'
    },
    // 自提码展示时机：已支付待自提阶段才有意义；取消单不展示
    showCode(s) {
      return ['paid', 'arrived', 'picked', 'completed'].includes(s)
    },

    fmtPrice(v) {
      if (v == null) return '--'
      const n = Number(v)
      if (Number.isNaN(n)) return '--'
      return n.toFixed(2)
    },
  },
}
</script>

<style lang="scss" scoped>
.ord {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  padding-bottom: 40rpx;
}

/* 状态 tab */
.ord-tabs {
  white-space: nowrap;
  background: #fff;
  padding: 0 12rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.03);
  position: sticky;
  top: 0;
  z-index: 9;
}
.ord-tab {
  display: inline-block;
  padding: 26rpx 28rpx;
  font-size: 30rpx;
  color: #666;
  position: relative;
}
.ord-tab--on {
  color: #ff7a45;
  font-weight: 700;
}
.ord-tab--on::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 8rpx;
  transform: translateX(-50%);
  width: 48rpx;
  height: 6rpx;
  background: #ff7a45;
  border-radius: 4rpx;
}

/* 状态 */
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 140rpx 0;
  color: #8a8a8a;
  font-size: 30rpx;
}
.state__emoji {
  font-size: 100rpx;
  margin-bottom: 20rpx;
}

/* 订单列表 */
.ord-list {
  padding: 24rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.ord-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 24rpx;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.ord-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 18rpx;
  border-bottom: 2rpx solid #f4f4f4;
}
.ord-card__no {
  font-size: 26rpx;
  color: #8a8a8a;
}
.ord-card__status {
  font-size: 30rpx;
  font-weight: 700;
}

/* 商品 */
.ord-goods {
  padding: 18rpx 0 6rpx;
}
.ord-good {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}
.ord-good__img {
  width: 110rpx;
  height: 110rpx;
  border-radius: 14rpx;
  background: #f0f0f0;
  flex-shrink: 0;
}
.ord-good__mid {
  flex: 1;
  min-width: 0;
  margin-left: 18rpx;
  display: flex;
  flex-direction: column;
}
.ord-good__name {
  font-size: 30rpx;
  color: #2b2b2b;
  font-weight: 600;
  /* 单行截断 */
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ord-good__spec {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 6rpx;
}
.ord-good__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-left: 12rpx;
}
.ord-good__price {
  font-size: 28rpx;
  color: #2b2b2b;
  font-weight: 600;
}
.ord-good__qty {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 6rpx;
}

/* 自提码 */
.ord-code {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff8f4;
  border: 2rpx dashed #ffb38a;
  border-radius: 14rpx;
  padding: 16rpx;
  margin: 8rpx 0 4rpx;
}
.ord-code__label {
  font-size: 26rpx;
  color: #ff7a45;
  margin-right: 16rpx;
}
.ord-code__val {
  font-size: 40rpx;
  font-weight: 800;
  letter-spacing: 6rpx;
  color: #e5484d;
}

/* 卡脚 */
.ord-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 18rpx;
  border-top: 2rpx solid #f4f4f4;
  margin-top: 8rpx;
}
.ord-card__amount {
  display: flex;
  align-items: baseline;
}
.ord-card__amountLabel {
  font-size: 26rpx;
  color: #8a8a8a;
  margin-right: 8rpx;
}
.ord-card__amountNum {
  font-size: 40rpx;
  font-weight: 800;
  color: #e5484d;
}
.ord-card__btns {
  display: flex;
  gap: 16rpx;
}
.ord-btn {
  font-size: 28rpx;
  padding: 14rpx 34rpx;
  border-radius: 36rpx;
  font-weight: 600;
}
.ord-btn--plain {
  color: #666;
  border: 2rpx solid #d8d8d8;
  background: #fff;
}
.ord-btn--primary {
  color: #fff;
  background: #ff7a45;
}

/* 翻页 */
.loadmore {
  text-align: center;
  color: #b0b0b0;
  font-size: 26rpx;
  padding: 6rpx 0 30rpx;
}
</style>

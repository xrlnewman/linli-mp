<template>
  <view class="wal">
    <!-- ============ 顶部：橙色余额大卡 ============ -->
    <view class="wal-head">
      <text class="wal-head__label">账户余额（元）</text>
      <view class="wal-head__balance">
        <text class="wal-head__symbol">¥</text>
        <text class="wal-head__num">{{ money(summary.balance) }}</text>
      </view>

      <!-- 三个小指标：积分 / 累计充值 / 累计消费 -->
      <view class="wal-stats">
        <view class="wal-stats__item">
          <text class="wal-stats__num">{{ points }}</text>
          <text class="wal-stats__label">积分</text>
        </view>
        <view class="wal-stats__divider"></view>
        <view class="wal-stats__item">
          <text class="wal-stats__num">{{ money(summary.total_recharge) }}</text>
          <text class="wal-stats__label">累计充值</text>
        </view>
        <view class="wal-stats__divider"></view>
        <view class="wal-stats__item">
          <text class="wal-stats__num">{{ money(summary.total_consume) }}</text>
          <text class="wal-stats__label">累计消费</text>
        </view>
      </view>

      <!-- 醒目充值大按钮 -->
      <view class="wal-recharge" @tap="goRecharge">
        <text class="wal-recharge__icon">＋</text>
        <text class="wal-recharge__text">充 值</text>
      </view>
    </view>

    <!-- ============ 收支明细 ============ -->
    <view class="wal-list">
      <view class="wal-list__head">
        <text class="wal-list__title">收支明细</text>
      </view>

      <!-- 首屏加载 -->
      <view v-if="loading && list.length === 0" class="state">
        <text class="state__emoji">⏳</text>
        <text class="state__text">加载中…</text>
      </view>

      <!-- 空态 -->
      <view v-else-if="list.length === 0" class="state">
        <text class="state__emoji">📭</text>
        <text class="state__text">还没有收支记录</text>
      </view>

      <!-- 明细条目 -->
      <view v-else class="wal-items">
        <view v-for="it in list" :key="it.id" class="wal-item">
          <!-- 左侧类型色块 -->
          <view class="wal-item__tag" :style="{ background: typeColor(it.type) }">
            {{ typeText(it.type) }}
          </view>
          <!-- 中间标题 + 时间 -->
          <view class="wal-item__mid">
            <text class="wal-item__title">{{ it.title || typeText(it.type) }}</text>
            <text class="wal-item__time">{{ fmtTime(it.created_at) }}</text>
          </view>
          <!-- 右侧金额（带符号）+ 余额 -->
          <view class="wal-item__right">
            <text class="wal-item__amount" :style="{ color: amountColor(it.amount) }">
              {{ fmtSigned(it.amount) }}
            </text>
            <text class="wal-item__balance">余额 {{ money(it.balance_after) }}</text>
          </view>
        </view>
      </view>

      <!-- 翻页提示 -->
      <view v-if="list.length > 0" class="loadmore">
        <text v-if="loadingMore">加载中…</text>
        <text v-else-if="page >= lastPage">— 已经到底啦 —</text>
        <text v-else>上拉加载更多</text>
      </view>
    </view>
  </view>
</template>

<script>
import { walletApi } from '@/api/index'

export default {
  data() {
    return {
      summary: { balance: '0', points: 0, total_recharge: '0', total_consume: '0' },
      list: [],
      page: 1,
      perPage: 15,
      lastPage: 1,
      loading: false,
      loadingMore: false,
    }
  },

  computed: {
    // 积分取整展示
    points() {
      const n = Number(this.summary.points)
      return Number.isNaN(n) ? 0 : Math.round(n)
    },
  },

  // 每次显示都刷新（充值/消费后回来要看到最新）
  onShow() {
    this.loadSummary()
    this.loadFirst()
  },

  onReachBottom() {
    this.loadMore()
  },

  methods: {
    // 拉钱包概览
    async loadSummary() {
      try {
        const d = await walletApi.summary()
        if (d) this.summary = { ...this.summary, ...d }
      } catch (e) {
        // request 已 toast
      }
    },

    // 拉收支明细第一页
    async loadFirst() {
      this.loading = true
      try {
        const d = await walletApi.transactions({ page: 1, per_page: this.perPage })
        this.list = d.list || []
        this.page = d.page || 1
        this.lastPage = d.last_page || 1
      } catch (e) {
        this.list = []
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
        const d = await walletApi.transactions({ page: next, per_page: this.perPage })
        this.list = this.list.concat(d.list || [])
        this.page = d.page || next
        this.lastPage = d.last_page || this.lastPage
      } catch (e) {
        // 失败不动 page
      } finally {
        this.loadingMore = false
      }
    },

    goRecharge() {
      uni.navigateTo({ url: '/pages/wallet/recharge' })
    },

    // 类型中文标签
    typeText(t) {
      const map = {
        recharge: '充值',
        consume: '消费',
        refund: '退款',
        commission: '佣金',
        adjust: '调整',
      }
      return map[t] || '其他'
    },
    // 类型色块：充值绿、消费红、退款橙、佣金蓝、调整灰
    typeColor(t) {
      const map = {
        recharge: '#52b788',
        consume: '#e5484d',
        refund: '#ff7a45',
        commission: '#3a86ff',
        adjust: '#8a8a8a',
      }
      return map[t] || '#8a8a8a'
    },
    // 金额符号色：>=0 绿，<0 红
    amountColor(v) {
      return Number(v) < 0 ? '#e5484d' : '#52b788'
    },

    // 金额：字符串转两位小数
    money(v) {
      const n = Number(v)
      return Number.isNaN(n) ? '0.00' : n.toFixed(2)
    },
    // 带符号金额：后端 amount 已带 +/- 号
    fmtSigned(v) {
      const n = Number(v)
      if (Number.isNaN(n)) return '0.00'
      const s = n.toFixed(2)
      return n >= 0 ? `+${s}` : s // 负数自带 -
    },
    // 流水时间是 ISO（带 T），转 'YYYY-MM-DD HH:mm'
    fmtTime(t) {
      if (!t) return ''
      return String(t).replace('T', ' ').slice(0, 16)
    },
  },
}
</script>

<style lang="scss" scoped>
.wal {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  padding-bottom: 40rpx;
}

/* ============ 顶部余额大卡 ============ */
.wal-head {
  background: linear-gradient(135deg, #ff7a45 0%, #ff9a45 100%);
  padding: 40rpx 40rpx 48rpx;
}
.wal-head__label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 28rpx;
}
.wal-head__balance {
  display: flex;
  align-items: baseline;
  margin-top: 12rpx;
}
.wal-head__symbol {
  color: #fff;
  font-size: 44rpx;
  font-weight: 700;
  margin-right: 6rpx;
}
.wal-head__num {
  color: #fff;
  font-size: 88rpx;
  font-weight: 800;
  line-height: 1.1;
}

/* 三个小指标 */
.wal-stats {
  display: flex;
  align-items: center;
  margin-top: 36rpx;
  background: rgba(255, 255, 255, 0.18);
  border-radius: 24rpx;
  padding: 26rpx 0;
}
.wal-stats__item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.wal-stats__num {
  color: #fff;
  font-size: 36rpx;
  font-weight: 700;
}
.wal-stats__label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 24rpx;
  margin-top: 8rpx;
}
.wal-stats__divider {
  width: 2rpx;
  height: 56rpx;
  background: rgba(255, 255, 255, 0.3);
}

/* 充值大按钮 */
.wal-recharge {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 92rpx;
  margin-top: 36rpx;
  background: #fff;
  border-radius: 46rpx;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.12);
}
.wal-recharge__icon {
  font-size: 40rpx;
  font-weight: 700;
  color: $linli-primary;
  margin-right: 10rpx;
}
.wal-recharge__text {
  font-size: 34rpx;
  font-weight: 700;
  color: $linli-primary;
  letter-spacing: 4rpx;
}

/* ============ 收支明细 ============ */
.wal-list {
  margin: 28rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 8rpx 28rpx 16rpx;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.wal-list__head {
  padding: 24rpx 0 8rpx;
}
.wal-list__title {
  font-size: 34rpx;
  font-weight: 700;
  color: #2b2b2b;
}

/* 状态 */
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
  color: #8a8a8a;
  font-size: 30rpx;
}
.state__emoji {
  font-size: 100rpx;
  margin-bottom: 20rpx;
}

/* 明细条目 */
.wal-items {
  display: flex;
  flex-direction: column;
}
.wal-item {
  display: flex;
  align-items: center;
  padding: 26rpx 0;
  border-bottom: 2rpx solid #f4f4f4;
}
.wal-item:last-child {
  border-bottom: none;
}
.wal-item__tag {
  flex-shrink: 0;
  width: 88rpx;
  height: 56rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14rpx;
  color: #fff;
  font-size: 26rpx;
  font-weight: 600;
}
.wal-item__mid {
  flex: 1;
  min-width: 0;
  margin-left: 22rpx;
  display: flex;
  flex-direction: column;
}
.wal-item__title {
  font-size: 30rpx;
  color: #2b2b2b;
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.wal-item__time {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 8rpx;
}
.wal-item__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-left: 16rpx;
  flex-shrink: 0;
}
.wal-item__amount {
  font-size: 36rpx;
  font-weight: 800;
}
.wal-item__balance {
  font-size: 22rpx;
  color: #b0b0b0;
  margin-top: 8rpx;
}

/* 翻页 */
.loadmore {
  text-align: center;
  color: #b0b0b0;
  font-size: 26rpx;
  padding: 24rpx 0 12rpx;
}
</style>

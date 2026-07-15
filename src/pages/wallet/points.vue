<template>
  <view class="pts">
    <!-- ============ 顶部：积分大卡 ============ -->
    <view class="pts-head">
      <text class="pts-head__label">当前积分</text>
      <view class="pts-head__value">
        <text class="pts-head__num">{{ points }}</text>
        <text class="pts-head__unit">分</text>
      </view>
      <text class="pts-head__tip">购物消费可累积积分</text>
    </view>

    <!-- ============ 积分明细 ============ -->
    <view class="pts-list">
      <view class="pts-list__head">
        <text class="pts-list__title">积分明细</text>
      </view>

      <!-- 首屏加载 -->
      <view v-if="loading && list.length === 0" class="state">
        <text class="state__emoji">⏳</text>
        <text class="state__text">加载中…</text>
      </view>

      <!-- 空态 -->
      <view v-else-if="list.length === 0" class="state">
        <text class="state__emoji">🎯</text>
        <text class="state__text">还没有积分记录</text>
      </view>

      <!-- 明细条目 -->
      <view v-else class="pts-items">
        <view v-for="it in list" :key="it.id" class="pts-item">
          <view class="pts-item__mid">
            <text class="pts-item__title">{{ it.title || '积分变动' }}</text>
            <text class="pts-item__time">{{ fmtTime(it.created_at) }}</text>
          </view>
          <view class="pts-item__right">
            <text class="pts-item__change" :style="{ color: changeColor(it.change) }">
              {{ fmtSigned(it.change) }}
            </text>
            <text class="pts-item__balance">余 {{ intVal(it.balance_after) }}</text>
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
import { useUserStore } from '@/stores/user'

export default {
  data() {
    return {
      curPoints: 0,
      list: [],
      page: 1,
      perPage: 15,
      lastPage: 1,
      loading: false,
      loadingMore: false,
    }
  },

  computed: {
    points() {
      const n = Number(this.curPoints)
      return Number.isNaN(n) ? 0 : Math.round(n)
    },
  },

  onShow() {
    // 先用 store 快照兜底显示，再拉概览刷新当前积分
    const u = useUserStore()
    if (u.info && u.info.points != null) this.curPoints = u.info.points
    this.loadSummary()
    this.loadFirst()
  },

  onReachBottom() {
    this.loadMore()
  },

  methods: {
    // 拉概览只为取最新积分
    async loadSummary() {
      try {
        const d = await walletApi.summary()
        if (d && d.points != null) this.curPoints = d.points
      } catch (e) {
        // request 已 toast
      }
    },

    async loadFirst() {
      this.loading = true
      try {
        const d = await walletApi.points({ page: 1, per_page: this.perPage })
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
        const d = await walletApi.points({ page: next, per_page: this.perPage })
        this.list = this.list.concat(d.list || [])
        this.page = d.page || next
        this.lastPage = d.last_page || this.lastPage
      } catch (e) {
        // 失败不动 page
      } finally {
        this.loadingMore = false
      }
    },

    // 变动符号色：>=0 绿，<0 红
    changeColor(v) {
      return Number(v) < 0 ? '#e5484d' : '#52b788'
    },
    // 带符号变动（积分为整数）
    fmtSigned(v) {
      const n = Number(v)
      if (Number.isNaN(n)) return '0'
      const i = Math.round(n)
      return i >= 0 ? `+${i}` : `${i}` // 负数自带 -
    },
    intVal(v) {
      const n = Number(v)
      return Number.isNaN(n) ? 0 : Math.round(n)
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
.pts {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  padding-bottom: 40rpx;
}

/* ============ 顶部积分大卡 ============ */
.pts-head {
  background: linear-gradient(135deg, #52b788 0%, #74c69d 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 56rpx 40rpx 52rpx;
}
.pts-head__label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 28rpx;
}
.pts-head__value {
  display: flex;
  align-items: baseline;
  margin-top: 12rpx;
}
.pts-head__num {
  color: #fff;
  font-size: 96rpx;
  font-weight: 800;
  line-height: 1.1;
}
.pts-head__unit {
  color: #fff;
  font-size: 36rpx;
  font-weight: 600;
  margin-left: 12rpx;
}
.pts-head__tip {
  color: rgba(255, 255, 255, 0.9);
  font-size: 26rpx;
  margin-top: 18rpx;
}

/* ============ 积分明细 ============ */
.pts-list {
  margin: 28rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 8rpx 28rpx 16rpx;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.pts-list__head {
  padding: 24rpx 0 8rpx;
}
.pts-list__title {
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
.pts-items {
  display: flex;
  flex-direction: column;
}
.pts-item {
  display: flex;
  align-items: center;
  padding: 28rpx 0;
  border-bottom: 2rpx solid #f4f4f4;
}
.pts-item:last-child {
  border-bottom: none;
}
.pts-item__mid {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.pts-item__title {
  font-size: 30rpx;
  color: #2b2b2b;
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.pts-item__time {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 8rpx;
}
.pts-item__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-left: 16rpx;
  flex-shrink: 0;
}
.pts-item__change {
  font-size: 38rpx;
  font-weight: 800;
}
.pts-item__balance {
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

<template>
  <view class="profile">
    <!-- ============ 已登录：用户卡 ============ -->
    <view v-if="isLogin" class="prof-head">
      <view class="prof-user">
        <image v-if="info.avatar" class="prof-user__avatar" :src="info.avatar" mode="aspectFill" />
        <view v-else class="prof-user__avatar prof-user__avatar--ph">👤</view>
        <view class="prof-user__main">
          <text class="prof-user__name">{{ info.nickname || '邻里用户' }}</text>
          <text v-if="info.is_leader" class="prof-user__tag">🏪 团长</text>
        </view>
      </view>
      <!-- 余额 / 积分 -->
      <view class="prof-assets">
        <view class="prof-assets__item" @tap="onWallet">
          <text class="prof-assets__num">¥{{ money(info.balance) }}</text>
          <text class="prof-assets__label">余额</text>
        </view>
        <view class="prof-assets__divider"></view>
        <view class="prof-assets__item" @tap="onPoints">
          <text class="prof-assets__num">{{ info.points || 0 }}</text>
          <text class="prof-assets__label">积分</text>
        </view>
      </view>
    </view>

    <!-- ============ 未登录：引导卡 ============ -->
    <view v-else class="prof-guide">
      <view class="prof-guide__avatar">👋</view>
      <text class="prof-guide__title">你好，邻居</text>
      <text class="prof-guide__desc">登录后查看订单、跑腿和搭子</text>
      <button class="l-btn l-btn--primary l-btn--block prof-guide__btn" @tap="goLogin">去登录</button>
    </view>

    <!-- ============ 团长工作台入口（仅团长可见） ============ -->
    <view v-if="isLogin && info.is_leader" class="prof-leader" @tap="goLeader">
      <text class="prof-leader__icon">🏪</text>
      <view class="prof-leader__main">
        <text class="prof-leader__title">团长工作台</text>
        <text class="prof-leader__sub">核销自提 · 开团 · 看佣金</text>
      </view>
      <text class="prof-leader__arrow">›</text>
    </view>

    <!-- ============ 功能宫格（大图标） ============ -->
    <view class="prof-grid">
      <view
        v-for="g in grid"
        :key="g.key"
        class="prof-grid__item"
        @tap="onGrid(g)"
      >
        <text class="prof-grid__icon">{{ g.icon }}</text>
        <text class="prof-grid__label">{{ g.label }}</text>
      </view>
    </view>

    <!-- ============ 退出登录 ============ -->
    <view v-if="isLogin" class="prof-logout">
      <button class="l-btn l-btn--plain l-btn--block" @tap="onLogout">退出登录</button>
    </view>
  </view>
</template>

<script>
import { authApi } from '@/api/index'
import { useUserStore } from '@/stores/user'

export default {
  data() {
    return {
      isLogin: false,
      info: {}, // 用户资料快照（avatar/nickname/balance/points/is_leader）
      // 功能宫格：大图标、少字
      grid: [
        { key: 'order', icon: '📦', label: '我的订单', url: '/pages/order/list' },
        { key: 'errand', icon: '🛵', label: '我的跑腿', tab: '/pages/errand/index' },
        { key: 'companion', icon: '🧑‍🤝‍🧑', label: '我的搭子', tab: '/pages/companion/index' },
        { key: 'wallet', icon: '💰', label: '钱包积分', url: '/pages/wallet/index' },
      ],
    }
  },

  // tab 页：每次显示都刷新登录态 + 拉最新资料
  onShow() {
    this.syncUser()
  },

  methods: {
    // 同步登录态：从 store 取快照，已登录再拉 me() 回填最新余额/积分
    syncUser() {
      const u = useUserStore()
      this.isLogin = u.isLogin
      this.info = u.info ? { ...u.info } : {}
      if (this.isLogin) {
        this.fetchMe()
      }
    },

    // 拉最新资料回填（me 返回的 balance 是字符串）
    async fetchMe() {
      try {
        const me = await authApi.me()
        if (me) {
          this.info = { ...this.info, ...me }
          // 同步回 store，让别的页面也拿到最新
          useUserStore().setUser(this.info)
        }
      } catch (e) {
        // 401 已被 request 拦截跳登录；其他错误保留本地快照
      }
    },

    // 金额：字符串转两位小数
    money(v) {
      const n = Number(v)
      return Number.isNaN(n) ? '0.00' : n.toFixed(2)
    },

    // 宫格点击：未登录一律引导登录；已登录 tab 用 switchTab，普通页 navigateTo
    onGrid(g) {
      if (!this.isLogin) {
        return this.askLogin()
      }
      if (g.tab) return uni.switchTab({ url: g.tab })
      if (g.url) return uni.navigateTo({ url: g.url })
    },

    // 点余额：进钱包
    onWallet() {
      if (!this.isLogin) return this.askLogin()
      uni.navigateTo({ url: '/pages/wallet/index' })
    },
    // 点积分：进积分明细
    onPoints() {
      if (!this.isLogin) return this.askLogin()
      uni.navigateTo({ url: '/pages/wallet/points' })
    },

    // 未登录点需登录的项：提示并引导
    askLogin() {
      uni.showModal({
        title: '提示',
        content: '请先登录',
        confirmText: '去登录',
        success: (r) => {
          if (r.confirm) this.goLogin()
        },
      })
    },

    goLogin() {
      uni.navigateTo({ url: '/pages/login/login' })
    },
    goLeader() {
      uni.navigateTo({ url: '/pages/leader/index' })
    },

    // 退出登录：清态 + 刷新
    onLogout() {
      uni.showModal({
        title: '退出登录',
        content: '确定要退出吗？',
        success: (r) => {
          if (!r.confirm) return
          useUserStore().logout()
          this.syncUser()
          uni.showToast({ title: '已退出', icon: 'none' })
        },
      })
    },
  },
}
</script>

<style lang="scss" scoped>
.profile {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  padding-bottom: 40rpx;
}

/* ============ 已登录头部 ============ */
.prof-head {
  background: linear-gradient(135deg, #ff7a45 0%, #ff9a45 100%);
  padding: 50rpx 36rpx 40rpx;
}
.prof-user {
  display: flex;
  align-items: center;
}
.prof-user__avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: #fff;
  flex-shrink: 0;
}
.prof-user__avatar--ph {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 64rpx;
}
.prof-user__main {
  margin-left: 26rpx;
  display: flex;
  flex-direction: column;
}
.prof-user__name {
  color: #fff;
  font-size: 40rpx;
  font-weight: 700;
}
.prof-user__tag {
  margin-top: 12rpx;
  align-self: flex-start;
  font-size: 24rpx;
  color: #fff;
  background: rgba(255, 255, 255, 0.25);
  border-radius: 20rpx;
  padding: 4rpx 18rpx;
}

/* 资产卡：余额 / 积分 */
.prof-assets {
  display: flex;
  align-items: center;
  margin-top: 36rpx;
  background: rgba(255, 255, 255, 0.18);
  border-radius: 24rpx;
  padding: 26rpx 0;
}
.prof-assets__item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.prof-assets__num {
  color: #fff;
  font-size: 44rpx;
  font-weight: 800;
}
.prof-assets__label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 26rpx;
  margin-top: 8rpx;
}
.prof-assets__divider {
  width: 2rpx;
  height: 60rpx;
  background: rgba(255, 255, 255, 0.3);
}

/* ============ 未登录引导 ============ */
.prof-guide {
  background: linear-gradient(135deg, #ff7a45 0%, #ff9a45 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 70rpx 50rpx 80rpx;
}
.prof-guide__avatar {
  width: 130rpx;
  height: 130rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 70rpx;
}
.prof-guide__title {
  color: #fff;
  font-size: 40rpx;
  font-weight: 700;
  margin-top: 28rpx;
}
.prof-guide__desc {
  color: rgba(255, 255, 255, 0.9);
  font-size: 28rpx;
  margin-top: 14rpx;
}
.prof-guide__btn {
  margin-top: 44rpx;
  background: #fff !important;
  color: $linli-primary !important;
}

/* ============ 团长入口 ============ */
.prof-leader {
  display: flex;
  align-items: center;
  margin: 28rpx;
  padding: 30rpx 28rpx;
  background: $linli-secondary-light;
  border-radius: 24rpx;
  box-shadow: 0 6rpx 18rpx rgba(82, 183, 136, 0.15);
}
.prof-leader__icon {
  font-size: 60rpx;
  margin-right: 24rpx;
}
.prof-leader__main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.prof-leader__title {
  font-size: 34rpx;
  font-weight: 700;
  color: #2b2b2b;
}
.prof-leader__sub {
  font-size: 26rpx;
  color: #5a8f73;
  margin-top: 8rpx;
}
.prof-leader__arrow {
  font-size: 48rpx;
  color: $linli-secondary;
}

/* ============ 功能宫格 ============ */
.prof-grid {
  display: flex;
  flex-wrap: wrap;
  margin: 0 28rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 20rpx 0;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.prof-grid__item {
  width: 25%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 26rpx 0;
}
.prof-grid__icon {
  font-size: 60rpx;
  line-height: 1;
}
.prof-grid__label {
  font-size: 26rpx;
  color: #2b2b2b;
  margin-top: 16rpx;
}

/* ============ 退出 ============ */
.prof-logout {
  margin: 50rpx 28rpx 0;
}
</style>

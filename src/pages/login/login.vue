<template>
  <view class="login">
    <!-- 大 logo + 温暖说明：少字、大图、高对比 -->
    <view class="login-hero">
      <view class="login-hero__logo">邻里</view>
      <text class="login-hero__sub">街坊邻居 · 一起团 · 跑腿搭子</text>
      <text class="login-hero__desc">登录后就能下单、看订单啦</text>
    </view>

    <view class="login-body">
      <!-- 微信一键登录大按钮 -->
      <button class="l-btn l-btn--primary l-btn--block login-wx" :loading="loading" :disabled="loading" @tap="onLogin">
        <text class="login-wx__icon">💚</text>
        <text>微信一键登录</text>
      </button>

      <!-- 测试 code 输入框：仅 H5/开发联调用。真机小程序走 uni.login 自动拿 code，不显示此框 -->
      <!-- #ifndef MP-WEIXIN -->
      <view class="login-code">
        <text class="login-code__label">测试 code</text>
        <input
          class="login-code__input"
          v-model="code"
          placeholder="默认 test，可填 leader1 / buyer1"
          placeholder-class="login-code__ph"
        />
      </view>
      <text class="login-code__tip">H5/开发用此 code 登录；真机小程序自动微信授权</text>
      <!-- #endif -->
    </view>
  </view>
</template>

<script>
import { useUserStore } from '@/stores/user'

export default {
  data() {
    return {
      loading: false,
      // 默认 test，方便切 leader1 / buyer1 测不同角色
      code: 'test',
    }
  },

  onShow() {
    // 已登录则提示并返回，避免重复登录
    const u = useUserStore()
    if (u.isLogin) {
      uni.showToast({ title: '你已登录', icon: 'none' })
      setTimeout(() => this.back(), 600)
    }
  },

  methods: {
    // 微信一键登录：
    // - 小程序(MP-WEIXIN)：uni.login({provider:'weixin'}) 拿真实 code → wechatLogin
    // - 其它平台(H5/开发)：用输入框的 code（默认 test），方便本地联调切角色
    async onLogin() {
      if (this.loading) return
      this.loading = true
      try {
        const code = await this.getLoginCode()
        const u = useUserStore()
        await u.wechatLogin(code)
        uni.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => this.back(), 600)
      } catch (e) {
        // uni.login 失败 / request 已统一 toast，这里兜底
      } finally {
        this.loading = false
      }
    },

    // 拿登录 code：小程序走 uni.login 真实授权，H5 用输入框 code
    getLoginCode() {
      // #ifdef MP-WEIXIN
      return new Promise((resolve, reject) => {
        uni.login({
          provider: 'weixin',
          success: (res) => {
            if (res.code) resolve(res.code)
            else reject(new Error('获取微信 code 失败'))
          },
          fail: (err) => {
            uni.showToast({ title: '微信授权失败', icon: 'none' })
            reject(err)
          },
        })
      })
      // #endif
      // #ifndef MP-WEIXIN
      return Promise.resolve(this.code || 'test')
      // #endif
    },

    // 成功后返回上一页；无上一页则回「我的」tab
    back() {
      uni.navigateBack({
        delta: 1,
        fail: () => uni.switchTab({ url: '/pages/profile/index' }),
      })
    },
  },
}
</script>

<style lang="scss" scoped>
.login {
  min-height: 100vh;
  background: $uni-bg-color-grey;
}

/* 顶部品牌区：橙色渐变，延续首页主题 */
.login-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: linear-gradient(135deg, #ff7a45 0%, #ff9a45 100%);
  padding: 120rpx 40rpx 90rpx;
}
.login-hero__logo {
  width: 180rpx;
  height: 180rpx;
  border-radius: 44rpx;
  background: #fff;
  color: $linli-primary;
  font-size: 72rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10rpx 30rpx rgba(0, 0, 0, 0.12);
}
.login-hero__sub {
  color: #fff;
  font-size: 34rpx;
  font-weight: 600;
  margin-top: 36rpx;
}
.login-hero__desc {
  color: rgba(255, 255, 255, 0.9);
  font-size: 28rpx;
  margin-top: 14rpx;
}

/* 登录操作区 */
.login-body {
  padding: 70rpx 50rpx;
}
.login-wx {
  height: 96rpx;
  font-size: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.login-wx__icon {
  font-size: 40rpx;
  margin-right: 14rpx;
}

.login-code {
  display: flex;
  align-items: center;
  margin-top: 56rpx;
  background: #fff;
  border-radius: 20rpx;
  padding: 0 28rpx;
  height: 88rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}
.login-code__label {
  font-size: 30rpx;
  color: #2b2b2b;
  font-weight: 600;
  margin-right: 20rpx;
  flex-shrink: 0;
}
.login-code__input {
  flex: 1;
  font-size: 30rpx;
  color: #2b2b2b;
}
.login-code__ph {
  color: #b0b0b0;
}
.login-code__tip {
  display: block;
  text-align: center;
  font-size: 26rpx;
  color: #8a8a8a;
  margin-top: 24rpx;
}
</style>

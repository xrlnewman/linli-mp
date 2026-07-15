<template>
  <view class="rc">
    <!-- ============ 快捷金额宫格 ============ -->
    <view class="rc-card">
      <text class="rc-card__title">充值金额</text>
      <view class="rc-grid">
        <view
          v-for="amt in quickAmounts"
          :key="amt"
          class="rc-grid__item"
          :class="{ 'rc-grid__item--on': !custom && amount === amt }"
          @tap="pickAmount(amt)"
        >
          <text class="rc-grid__num">¥{{ amt }}</text>
        </view>
        <!-- 自定义 -->
        <view
          class="rc-grid__item"
          :class="{ 'rc-grid__item--on': custom }"
          @tap="pickCustom"
        >
          <text class="rc-grid__num rc-grid__num--custom">自定义</text>
        </view>
      </view>

      <!-- 自定义输入框 -->
      <view v-if="custom" class="rc-input">
        <text class="rc-input__symbol">¥</text>
        <input
          class="rc-input__field"
          type="digit"
          v-model="customValue"
          placeholder="请输入充值金额"
          placeholder-class="rc-input__ph"
          @input="onCustomInput"
        />
      </view>
    </view>

    <!-- ============ 支付方式 ============ -->
    <view class="rc-card">
      <text class="rc-card__title">支付方式</text>
      <view class="rc-pay">
        <view
          v-for="p in payChannels"
          :key="p.value"
          class="rc-pay__item"
          :class="{ 'rc-pay__item--on': channel === p.value }"
          @tap="channel = p.value"
        >
          <text class="rc-pay__icon">{{ p.icon }}</text>
          <text class="rc-pay__name">{{ p.label }}</text>
          <text class="rc-pay__radio">{{ channel === p.value ? '●' : '○' }}</text>
        </view>
      </view>
    </view>

    <!-- ============ 底部确认充值 ============ -->
    <view class="rc-foot">
      <view class="rc-foot__amount">
        <text class="rc-foot__label">实付</text>
        <text class="rc-foot__num">¥{{ payAmountText }}</text>
      </view>
      <button
        class="l-btn l-btn--primary rc-foot__btn"
        :class="{ 'l-btn--disabled': !canPay || submitting }"
        :disabled="!canPay || submitting"
        @tap="onConfirm"
      >
        {{ submitting ? '提交中…' : `确认充值 ¥${payAmountText}` }}
      </button>
    </view>
  </view>
</template>

<script>
import { walletApi } from '@/api/index'

export default {
  data() {
    return {
      quickAmounts: [10, 30, 50, 100, 200],
      amount: 50, // 当前选中的快捷金额
      custom: false, // 是否处于自定义模式
      customValue: '', // 自定义输入值（字符串）
      channel: 'wechat',
      payChannels: [
        { value: 'wechat', label: '微信支付', icon: '💚' },
        { value: 'alipay', label: '支付宝', icon: '🔵' },
      ],
      submitting: false,
    }
  },

  computed: {
    // 实际充值金额（元，数字）
    payAmount() {
      if (this.custom) {
        const n = Number(this.customValue)
        return Number.isNaN(n) || n <= 0 ? 0 : n
      }
      return this.amount
    },
    // 展示用两位小数
    payAmountText() {
      return this.payAmount.toFixed(2)
    },
    // 是否可提交：金额 > 0
    canPay() {
      return this.payAmount > 0
    },
  },

  methods: {
    // 选快捷金额
    pickAmount(amt) {
      this.custom = false
      this.amount = amt
    },
    // 切到自定义
    pickCustom() {
      this.custom = true
    },
    // 自定义输入：限制最多两位小数
    onCustomInput(e) {
      let v = (e.detail && e.detail.value) || ''
      // 只保留数字和一个小数点，小数最多两位
      v = v.replace(/[^\d.]/g, '')
      const parts = v.split('.')
      if (parts.length > 2) v = parts[0] + '.' + parts[1]
      if (parts[1] && parts[1].length > 2) {
        v = parts[0] + '.' + parts[1].slice(0, 2)
      }
      this.customValue = v
    },

    // 确认充值
    async onConfirm() {
      if (!this.canPay || this.submitting) return
      this.submitting = true
      try {
        const res = await walletApi.recharge({
          amount: this.payAmount,
          channel: this.channel,
        })
        // 后端返回了支付参数：本地/H5 无法真支付，占位提示
        // 真机微信小程序下应用 uni.requestPayment(res.pay_params) 唤起收银台
        if (res && res.pay_params) {
          uni.showToast({ title: '请在微信内完成支付', icon: 'none' })
          // 真机示例（仅微信小程序生效）：
          // uni.requestPayment({
          //   provider: 'wxpay',
          //   ...res.pay_params,
          //   success: () => uni.navigateBack(),
          //   fail: () => uni.showToast({ title: '支付已取消', icon: 'none' }),
          // })
        } else {
          // 未带支付参数：当作充值受理成功提示
          uni.showToast({ title: '充值已提交', icon: 'none' })
        }
      } catch (e) {
        // 本地未开通支付会返回 40006「微信支付未开启」，request 已自动 toast
        // 这里兜底不崩即可（属预期场景）
      } finally {
        this.submitting = false
      }
    },
  },
}
</script>

<style lang="scss" scoped>
.rc {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  padding: 24rpx 24rpx 200rpx;
  box-sizing: border-box;
}

/* 卡片 */
.rc-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.rc-card__title {
  font-size: 32rpx;
  font-weight: 700;
  color: #2b2b2b;
}

/* 快捷金额宫格 */
.rc-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-top: 24rpx;
}
.rc-grid__item {
  width: calc((100% - 40rpx) / 3);
  height: 130rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 20rpx;
  background: #f6f7f9;
  border: 3rpx solid transparent;
  box-sizing: border-box;
}
.rc-grid__item--on {
  background: $linli-primary-light;
  border-color: $linli-primary;
}
.rc-grid__num {
  font-size: 44rpx;
  font-weight: 800;
  color: #2b2b2b;
}
.rc-grid__num--custom {
  font-size: 32rpx;
  font-weight: 700;
  color: #666;
}
.rc-grid__item--on .rc-grid__num {
  color: $linli-primary;
}

/* 自定义输入 */
.rc-input {
  display: flex;
  align-items: center;
  height: 100rpx;
  margin-top: 24rpx;
  padding: 0 28rpx;
  background: #f6f7f9;
  border-radius: 20rpx;
  border: 3rpx solid $linli-primary;
  box-sizing: border-box;
}
.rc-input__symbol {
  font-size: 44rpx;
  font-weight: 800;
  color: $linli-primary;
  margin-right: 12rpx;
}
.rc-input__field {
  flex: 1;
  height: 100rpx;
  font-size: 44rpx;
  font-weight: 700;
  color: #2b2b2b;
}
.rc-input__ph {
  font-size: 30rpx;
  font-weight: 400;
  color: #b0b0b0;
}

/* 支付方式 */
.rc-pay {
  margin-top: 16rpx;
}
.rc-pay__item {
  display: flex;
  align-items: center;
  height: 110rpx;
  padding: 0 8rpx;
  border-bottom: 2rpx solid #f4f4f4;
}
.rc-pay__item:last-child {
  border-bottom: none;
}
.rc-pay__icon {
  font-size: 48rpx;
  margin-right: 22rpx;
}
.rc-pay__name {
  flex: 1;
  font-size: 32rpx;
  font-weight: 600;
  color: #2b2b2b;
}
.rc-pay__radio {
  font-size: 36rpx;
  color: #c8c8c8;
}
.rc-pay__item--on .rc-pay__radio {
  color: $linli-primary;
}

/* 底部确认 */
.rc-foot {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  padding: 20rpx 28rpx calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -6rpx 20rpx rgba(0, 0, 0, 0.06);
}
.rc-foot__amount {
  display: flex;
  align-items: baseline;
  margin-bottom: 16rpx;
}
.rc-foot__label {
  font-size: 28rpx;
  color: #8a8a8a;
  margin-right: 12rpx;
}
.rc-foot__num {
  font-size: 48rpx;
  font-weight: 800;
  color: #e5484d;
}
.rc-foot__btn {
  width: 100%;
}
</style>

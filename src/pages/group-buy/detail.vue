<template>
  <view class="gbd">
    <!-- 加载中 -->
    <view v-if="loading" class="state">
      <text class="state__emoji">⏳</text>
      <text class="state__text">加载中…</text>
    </view>

    <!-- 详情内容 -->
    <block v-else-if="detail">
      <!-- 轮播图（product.images，无图回退封面） -->
      <swiper
        class="gbd-swiper"
        :indicator-dots="images.length > 1"
        :autoplay="false"
        indicator-active-color="#ff7a45"
      >
        <swiper-item v-for="(img, idx) in images" :key="idx">
          <image class="gbd-swiper__img" :src="img" mode="aspectFill" />
        </swiper-item>
      </swiper>

      <!-- 标题 + 价格区 -->
      <view class="l-card gbd-head">
        <view class="gbd-priceRow">
          <text class="gbd-priceLabel">团购价</text>
          <text class="gbd-price">
            ¥<text class="gbd-priceNum">{{ fmtPrice(curPrice) }}</text>
            <text class="gbd-unit" v-if="unit">/{{ unit }}</text>
          </text>
          <text class="gbd-market" v-if="curMarket">¥{{ fmtPrice(curMarket) }}</text>
        </view>
        <text class="gbd-title">{{ detail.title }}</text>
        <view class="gbd-subRow">
          <text class="gbd-seller">🏪 {{ sellerName }}</text>
          <text class="gbd-sold">已团 {{ detail.sold }}</text>
        </view>
        <view class="gbd-timeRow">
          <text class="gbd-time">⏰ 截单 {{ detail.end_at }}</text>
          <text class="gbd-time" v-if="detail.deliver_at">🚚 预计 {{ detail.deliver_at }} 送达</text>
        </view>
      </view>

      <!-- 选规格 -->
      <view class="l-card gbd-block">
        <text class="l-title">选规格</text>
        <view class="gbd-skus">
          <view
            v-for="sku in skus"
            :key="sku.id"
            class="gbd-sku"
            :class="{ 'gbd-sku--on': curSku && curSku.id === sku.id, 'gbd-sku--off': sku.remaining <= 0 }"
            @tap="onSelectSku(sku)"
          >
            <text class="gbd-sku__name">{{ sku.spec_name }}</text>
            <text class="gbd-sku__price">¥{{ fmtPrice(sku.group_price) }}</text>
            <text class="gbd-sku__stock">{{ sku.remaining > 0 ? '剩' + sku.remaining : '已抢光' }}</text>
          </view>
        </view>
        <text v-if="curSku && curSku.limit_per_user > 0" class="gbd-limit">每人限购 {{ curSku.limit_per_user }} 件</text>
      </view>

      <!-- 数量步进器 -->
      <view class="l-card gbd-block gbd-qty">
        <text class="l-title">购买数量</text>
        <view class="stepper">
          <view class="stepper__btn" :class="{ 'stepper__btn--dis': quantity <= 1 }" @tap="minus">−</view>
          <text class="stepper__num">{{ quantity }}</text>
          <view class="stepper__btn" :class="{ 'stepper__btn--dis': quantity >= maxQty }" @tap="plus">＋</view>
        </view>
      </view>

      <!-- 履约方式 -->
      <view class="l-card gbd-block">
        <text class="l-title">取货方式</text>
        <view class="gbd-ful">
          <view
            v-if="detail.allow_pickup"
            class="gbd-ful__opt"
            :class="{ 'gbd-ful__opt--on': fulfillment === 'pickup' }"
            @tap="setFulfillment('pickup')"
          >
            🏬 到点自提
          </view>
          <view
            v-if="detail.allow_delivery"
            class="gbd-ful__opt"
            :class="{ 'gbd-ful__opt--on': fulfillment === 'delivery' }"
            @tap="setFulfillment('delivery')"
          >
            🛵 送货上门
          </view>
        </view>

        <!-- 自提：选自提点 -->
        <view v-if="fulfillment === 'pickup'" class="gbd-pickup">
          <view
            v-for="p in points"
            :key="p.id"
            class="gbd-point"
            :class="{ 'gbd-point--on': pickupPointId === p.id }"
            @tap="pickupPointId = p.id"
          >
            <view class="gbd-point__radio">{{ pickupPointId === p.id ? '🟠' : '⚪' }}</view>
            <view class="gbd-point__info">
              <text class="gbd-point__name">{{ p.name }}</text>
              <text class="gbd-point__addr">📍 {{ p.address }}</text>
              <text class="gbd-point__contact" v-if="p.contact_phone">☎ {{ p.contact_name }} {{ p.contact_phone }}</text>
            </view>
          </view>
          <view v-if="points.length === 0" class="gbd-empty">暂无可用自提点</view>
        </view>

        <!-- 配送：填收货信息 -->
        <view v-if="fulfillment === 'delivery'" class="gbd-form">
          <view class="gbd-field">
            <text class="gbd-field__label">收货人</text>
            <input class="gbd-field__input" v-model="addr.name" placeholder="请输入姓名" placeholder-class="ph" />
          </view>
          <view class="gbd-field">
            <text class="gbd-field__label">手机号</text>
            <input class="gbd-field__input" v-model="addr.phone" type="number" maxlength="11" placeholder="请输入手机号" placeholder-class="ph" />
          </view>
          <view class="gbd-field">
            <text class="gbd-field__label">地址</text>
            <input class="gbd-field__input" v-model="addr.address" placeholder="详细收货地址" placeholder-class="ph" />
          </view>
        </view>
      </view>

      <!-- 备注 -->
      <view class="l-card gbd-block">
        <text class="l-title">备注</text>
        <input class="gbd-remark" v-model="remark" placeholder="选填，给团长留言" placeholder-class="ph" maxlength="200" />
      </view>

      <!-- 商品描述 -->
      <view class="l-card gbd-block" v-if="description">
        <text class="l-title">商品详情</text>
        <text class="gbd-desc">{{ description }}</text>
      </view>

      <!-- 占位，避免吸底条遮挡 -->
      <view class="gbd-bottom-holder"></view>

      <!-- 吸底下单条 -->
      <view class="gbd-bar">
        <view class="gbd-bar__left">
          <text class="gbd-bar__total">¥{{ fmtPrice(barTotal) }}</text>
          <text class="gbd-bar__hint">{{ orderable ? '含运费实付' : '该团已结束' }}</text>
        </view>
        <view
          class="gbd-bar__btn"
          :class="{ 'gbd-bar__btn--dis': !orderable || submitting }"
          @tap="onSubmit"
        >
          {{ submitting ? '提交中…' : '立即下单' }}
        </view>
      </view>
    </block>

    <!-- 详情拉取失败兜底 -->
    <view v-else class="state">
      <text class="state__emoji">😶</text>
      <text class="state__text">没找到这个团购</text>
    </view>
  </view>
</template>

<script>
import { groupBuyApi, pickupApi, orderApi } from '@/api/index'
import { useUserStore } from '@/stores/user'

export default {
  data() {
    return {
      id: '',
      loading: true,
      submitting: false,
      detail: null,
      curSku: null, // 当前选中 sku
      quantity: 1,
      fulfillment: '', // pickup / delivery
      points: [], // 自提点列表
      pickupPointId: null,
      addr: { name: '', phone: '', address: '' }, // 配送地址
      remark: '',
    }
  },

  computed: {
    images() {
      const d = this.detail
      if (!d) return []
      const imgs = (d.product && d.product.images) || []
      if (imgs.length) return imgs
      return [d.cover || '/static/placeholder.png']
    },
    skus() {
      return (this.detail && this.detail.skus) || []
    },
    unit() {
      return this.detail && this.detail.product ? this.detail.product.unit : ''
    },
    sellerName() {
      const p = this.detail && this.detail.product
      return p && p.seller ? p.seller.name : '社区好店'
    },
    description() {
      return this.detail && this.detail.product ? this.detail.product.description : ''
    },
    orderable() {
      return !!(this.detail && this.detail.orderable)
    },
    // 当前展示价：选中 sku 优先，否则取首个 sku
    curPrice() {
      if (this.curSku) return this.curSku.group_price
      return this.skus.length ? this.skus[0].group_price : null
    },
    curMarket() {
      if (this.curSku) return this.curSku.market_price
      return this.skus.length ? this.skus[0].market_price : null
    },
    // 数量上限：min(remaining, limit_per_user>0 ? limit_per_user : 99)
    maxQty() {
      if (!this.curSku) return 1
      const remain = this.curSku.remaining > 0 ? this.curSku.remaining : 1
      const limit = this.curSku.limit_per_user > 0 ? this.curSku.limit_per_user : 99
      return Math.max(1, Math.min(remain, limit))
    },
    // 吸底条总价（本地估算 = 单价*数量 + 配送费2元；下单前以 preview 为准）
    barTotal() {
      const price = Number(this.curPrice) || 0
      const goods = price * this.quantity
      const fee = this.fulfillment === 'delivery' ? 2 : 0
      return goods + fee
    },
  },

  onLoad(options) {
    this.id = options && options.id ? options.id : ''
    this.loadDetail()
  },

  methods: {
    async loadDetail() {
      this.loading = true
      try {
        const data = await groupBuyApi.show(this.id)
        this.detail = data
        // 默认选第一个有货的 sku；都没货则选第一个
        const skus = data.skus || []
        this.curSku = skus.find((s) => s.remaining > 0) || skus[0] || null
        // 默认履约：优先自提
        if (data.allow_pickup) this.fulfillment = 'pickup'
        else if (data.allow_delivery) this.fulfillment = 'delivery'
        // 自提需要自提点列表
        if (data.allow_pickup) this.loadPoints()
      } catch (e) {
        this.detail = null
      } finally {
        this.loading = false
      }
    },

    async loadPoints() {
      try {
        const data = await pickupApi.list()
        this.points = data || []
        // 默认选第一个自提点，省一次点击
        if (this.points.length && !this.pickupPointId) {
          this.pickupPointId = this.points[0].id
        }
      } catch (e) {
        this.points = []
      }
    },

    onSelectSku(sku) {
      if (sku.remaining <= 0) {
        uni.showToast({ title: '该规格已抢光', icon: 'none' })
        return
      }
      this.curSku = sku
      // 切规格后把数量收回到合法范围
      if (this.quantity > this.maxQty) this.quantity = this.maxQty
      if (this.quantity < 1) this.quantity = 1
    },

    setFulfillment(type) {
      this.fulfillment = type
    },

    minus() {
      if (this.quantity > 1) this.quantity--
    },
    plus() {
      if (this.quantity >= this.maxQty) {
        uni.showToast({ title: '不能再多啦', icon: 'none' })
        return
      }
      this.quantity++
    },

    // 组装下单/试算入参（自提带 point，配送带 address）
    buildPayload(withAddress) {
      const payload = {
        group_buy_sku_id: this.curSku.id,
        quantity: this.quantity,
        fulfillment_type: this.fulfillment,
        remark: this.remark || '',
      }
      if (this.fulfillment === 'pickup') {
        payload.pickup_point_id = this.pickupPointId
      } else if (this.fulfillment === 'delivery' && withAddress) {
        payload.delivery_address = {
          name: this.addr.name,
          phone: this.addr.phone,
          address: this.addr.address,
        }
      }
      return payload
    },

    // 前端先做一道必填校验，少打一次后端
    validate() {
      if (!this.curSku) {
        uni.showToast({ title: '请选择规格', icon: 'none' })
        return false
      }
      if (!this.fulfillment) {
        uni.showToast({ title: '请选择取货方式', icon: 'none' })
        return false
      }
      if (this.fulfillment === 'pickup' && !this.pickupPointId) {
        uni.showToast({ title: '请选择自提点', icon: 'none' })
        return false
      }
      if (this.fulfillment === 'delivery') {
        if (!this.addr.name || !this.addr.phone || !this.addr.address) {
          uni.showToast({ title: '请填写完整收货信息', icon: 'none' })
          return false
        }
      }
      return true
    },

    async onSubmit() {
      if (this.submitting) return
      if (!this.orderable) {
        uni.showToast({ title: '该团购已结束', icon: 'none' })
        return
      }
      // 未登录先引导登录
      const u = useUserStore()
      if (!u.isLogin) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        setTimeout(() => uni.navigateTo({ url: '/pages/login/login' }), 300)
        return
      }
      if (!this.validate()) return

      this.submitting = true
      try {
        // 1) 先试算（preview 也要求自提点/地址，故带上 address）
        const pre = await orderApi.preview(this.buildPayload(true))

        // 2) 展示算价二次确认
        const ok = await this.confirmPrice(pre)
        if (!ok) {
          this.submitting = false
          return
        }

        // 3) 创建订单（失败 request 已 toast，超卖/限购后端返回）
        await orderApi.create(this.buildPayload(true))
        uni.showToast({ title: '下单成功', icon: 'success' })
        setTimeout(() => {
          uni.navigateTo({ url: '/pages/order/list' })
        }, 800)
      } catch (e) {
        // request 已 toast
      } finally {
        this.submitting = false
      }
    },

    // 用 modal 展示 preview 算价，确认后再下单
    confirmPrice(pre) {
      const fee = Number(pre.delivery_fee) || 0
      const lines = [
        `${pre.spec_name} × ${pre.quantity}`,
        `商品：¥${this.fmtPrice(pre.goods_amount)}`,
      ]
      if (fee > 0) lines.push(`运费：¥${this.fmtPrice(pre.delivery_fee)}`)
      lines.push(`实付：¥${this.fmtPrice(pre.pay_amount)}`)
      return new Promise((resolve) => {
        uni.showModal({
          title: '确认下单',
          content: lines.join('\n'),
          confirmText: '去下单',
          confirmColor: '#ff7a45',
          success: (res) => resolve(!!res.confirm),
          fail: () => resolve(false),
        })
      })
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
.gbd {
  min-height: 100vh;
  background: $uni-bg-color-grey;
}

/* 状态 */
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 160rpx 0;
  color: #8a8a8a;
  font-size: 30rpx;
}
.state__emoji {
  font-size: 100rpx;
  margin-bottom: 20rpx;
}

/* 轮播 */
.gbd-swiper {
  width: 100%;
  height: 560rpx;
  background: #f0f0f0;
}
.gbd-swiper__img {
  width: 100%;
  height: 560rpx;
}

.gbd-block {
  margin: 0 20rpx 20rpx;
}

/* 头部价格区 */
.gbd-head {
  margin: 20rpx;
}
.gbd-priceRow {
  display: flex;
  align-items: baseline;
}
.gbd-priceLabel {
  font-size: 24rpx;
  color: #fff;
  background: #ff7a45;
  border-radius: 8rpx;
  padding: 4rpx 14rpx;
  margin-right: 14rpx;
}
.gbd-price {
  color: #e5484d;
  font-size: 34rpx;
  font-weight: 700;
}
.gbd-priceNum {
  font-size: 60rpx;
}
.gbd-unit {
  font-size: 28rpx;
  color: #8a8a8a;
  font-weight: 400;
}
.gbd-market {
  font-size: 28rpx;
  color: #b0b0b0;
  text-decoration: line-through;
  margin-left: 16rpx;
}
.gbd-title {
  display: block;
  font-size: 38rpx;
  font-weight: 700;
  color: #2b2b2b;
  margin: 16rpx 0 12rpx;
  line-height: 1.4;
}
.gbd-subRow {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.gbd-seller {
  font-size: 28rpx;
  color: #52b788;
  font-weight: 600;
}
.gbd-sold {
  font-size: 26rpx;
  color: #8a8a8a;
}
.gbd-timeRow {
  margin-top: 14rpx;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}
.gbd-time {
  font-size: 26rpx;
  color: #8a8a8a;
}

/* 规格 */
.gbd-skus {
  display: flex;
  flex-wrap: wrap;
  gap: 18rpx;
  margin-top: 18rpx;
}
.gbd-sku {
  min-width: 180rpx;
  border: 2rpx solid #e6e6e6;
  border-radius: 16rpx;
  padding: 16rpx 22rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: #fafafa;
}
.gbd-sku--on {
  border-color: #ff7a45;
  background: #fff1ea;
}
.gbd-sku--off {
  opacity: 0.5;
}
.gbd-sku__name {
  font-size: 30rpx;
  font-weight: 600;
  color: #2b2b2b;
}
.gbd-sku__price {
  font-size: 30rpx;
  color: #e5484d;
  font-weight: 700;
  margin: 6rpx 0;
}
.gbd-sku__stock {
  font-size: 22rpx;
  color: #8a8a8a;
}
.gbd-limit {
  display: block;
  font-size: 24rpx;
  color: #ff7a45;
  margin-top: 14rpx;
}

/* 步进器 */
.gbd-qty {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.stepper {
  display: flex;
  align-items: center;
}
.stepper__btn {
  width: 72rpx;
  height: 72rpx;
  line-height: 68rpx;
  text-align: center;
  font-size: 44rpx;
  color: #2b2b2b;
  background: #f2f2f2;
  border-radius: 16rpx;
}
.stepper__btn--dis {
  color: #c8c8c8;
}
.stepper__num {
  min-width: 90rpx;
  text-align: center;
  font-size: 36rpx;
  font-weight: 600;
}

/* 履约方式 */
.gbd-ful {
  display: flex;
  gap: 20rpx;
  margin-top: 18rpx;
}
.gbd-ful__opt {
  flex: 1;
  text-align: center;
  padding: 22rpx 0;
  border: 2rpx solid #e6e6e6;
  border-radius: 16rpx;
  font-size: 30rpx;
  color: #2b2b2b;
  background: #fafafa;
}
.gbd-ful__opt--on {
  border-color: #ff7a45;
  background: #fff1ea;
  color: #ff7a45;
  font-weight: 600;
}

/* 自提点 */
.gbd-pickup {
  margin-top: 18rpx;
}
.gbd-point {
  display: flex;
  align-items: flex-start;
  padding: 20rpx;
  border: 2rpx solid #eee;
  border-radius: 16rpx;
  margin-bottom: 16rpx;
}
.gbd-point--on {
  border-color: #ff7a45;
  background: #fff8f4;
}
.gbd-point__radio {
  font-size: 32rpx;
  margin-right: 16rpx;
  margin-top: 4rpx;
}
.gbd-point__info {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.gbd-point__name {
  font-size: 30rpx;
  font-weight: 600;
  color: #2b2b2b;
}
.gbd-point__addr {
  font-size: 26rpx;
  color: #8a8a8a;
  margin-top: 6rpx;
}
.gbd-point__contact {
  font-size: 24rpx;
  color: #b0b0b0;
  margin-top: 4rpx;
}
.gbd-empty {
  font-size: 28rpx;
  color: #b0b0b0;
  text-align: center;
  padding: 30rpx 0;
}

/* 配送表单 */
.gbd-form {
  margin-top: 18rpx;
}
.gbd-field {
  display: flex;
  align-items: center;
  border-bottom: 2rpx solid #f0f0f0;
  padding: 18rpx 0;
}
.gbd-field__label {
  width: 140rpx;
  font-size: 30rpx;
  color: #2b2b2b;
}
.gbd-field__input {
  flex: 1;
  font-size: 30rpx;
}
.gbd-remark {
  font-size: 30rpx;
  margin-top: 14rpx;
  border: 2rpx solid #f0f0f0;
  border-radius: 12rpx;
  padding: 18rpx;
}
.ph {
  color: #b8b8b8;
}

/* 描述 */
.gbd-desc {
  display: block;
  font-size: 28rpx;
  color: #555;
  line-height: 1.7;
  margin-top: 14rpx;
}

/* 吸底条 */
.gbd-bottom-holder {
  height: 140rpx;
}
.gbd-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 120rpx;
  background: #fff;
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  padding: 0 28rpx;
  padding-bottom: env(safe-area-inset-bottom);
}
.gbd-bar__left {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.gbd-bar__total {
  font-size: 46rpx;
  font-weight: 700;
  color: #e5484d;
}
.gbd-bar__hint {
  font-size: 24rpx;
  color: #8a8a8a;
}
.gbd-bar__btn {
  background: #ff7a45;
  color: #fff;
  font-size: 34rpx;
  font-weight: 700;
  padding: 24rpx 64rpx;
  border-radius: 48rpx;
}
.gbd-bar__btn--dis {
  background: #ccc;
}
</style>

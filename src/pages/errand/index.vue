<template>
  <view class="errand">
    <!-- 顶部分段 tab：抢单大厅 / 我发布的 / 我接的 -->
    <view class="seg">
      <view
        v-for="t in tabs"
        :key="t.key"
        class="seg__item"
        :class="{ 'seg__item--on': activeTab === t.key }"
        @tap="switchTab(t.key)"
      >
        <text class="seg__text">{{ t.label }}</text>
      </view>
    </view>

    <!-- 列表区 -->
    <scroll-view scroll-y class="list-wrap">
      <!-- 加载中 -->
      <view v-if="loading" class="state">加载中…</view>

      <!-- 空态 -->
      <view v-else-if="list.length === 0" class="state">
        <text class="state__emoji">📭</text>
        <text class="state__text">{{ emptyText }}</text>
      </view>

      <!-- 卡片列表 -->
      <view v-else class="cards">
        <view
          v-for="item in list"
          :key="item.id"
          class="ecard"
          @tap="openDetail(item.id)"
        >
          <!-- 头部：大类型图标 + 标题 + 状态 -->
          <view class="ecard__head">
            <text class="ecard__icon">{{ typeIcon(item.type) }}</text>
            <view class="l-flex-1">
              <text class="ecard__title">{{ item.title }}</text>
              <text class="ecard__type">{{ typeLabel(item.type) }}</text>
            </view>
            <text class="ecard__status" :class="statusClass(item.status)">{{ statusLabel(item.status) }}</text>
          </view>

          <!-- 到达地址 -->
          <view class="ecard__row">
            <text class="ecard__rowIcon">📍</text>
            <text class="ecard__rowText">{{ addrText(item.to_address) }}</text>
          </view>
          <!-- 期望时间 -->
          <view class="ecard__row" v-if="item.expect_time">
            <text class="ecard__rowIcon">🕐</text>
            <text class="ecard__rowText">{{ item.expect_time }}</text>
          </view>

          <!-- 底部：报酬大号 + 距离 + 操作按钮 -->
          <view class="ecard__foot">
            <view class="ecard__pay">
              <text class="ecard__payLabel">报酬</text>
              <text class="ecard__payNum">¥{{ money(item.pay_amount) }}</text>
              <text class="ecard__dist" v-if="item.distance"> · {{ Number(item.distance) }}km</text>
            </view>

            <!-- 抢单大厅：我来接 -->
            <view
              v-if="activeTab === 'hall'"
              class="ecard__btn ecard__btn--primary"
              @tap.stop="onAccept(item)"
            >我来接</view>

            <!-- 我发布的：按状态出按钮 -->
            <template v-else-if="activeTab === 'published'">
              <view
                v-if="item.pay_status === 'unpaid' && item.status !== 'cancelled'"
                class="ecard__btn ecard__btn--primary"
                @tap.stop="onPay(item)"
              >去支付</view>
              <view
                v-if="item.status === 'pending'"
                class="ecard__btn ecard__btn--plain"
                @tap.stop="onCancel(item)"
              >取消</view>
              <view
                v-if="item.status === 'completed'"
                class="ecard__btn ecard__btn--secondary"
                @tap.stop="openReview(item)"
              >评价</view>
            </template>

            <!-- 我接的：按状态出按钮 -->
            <template v-else>
              <view
                v-if="item.status === 'accepted'"
                class="ecard__btn ecard__btn--primary"
                @tap.stop="onStart(item)"
              >开始配送</view>
              <view
                v-if="item.status === 'in_progress'"
                class="ecard__btn ecard__btn--secondary"
                @tap.stop="onComplete(item)"
              >完成</view>
            </template>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 右下悬浮：发单 -->
    <view class="fab" @tap="openPublish">
      <text class="fab__plus">＋</text>
      <text class="fab__text">发单</text>
    </view>

    <!-- ============ 详情弹层 ============ -->
    <view v-if="showDetail" class="mask" @tap="closeDetail">
      <view class="sheet" @tap.stop>
        <view class="sheet__head">
          <text class="sheet__title">订单详情</text>
          <text class="sheet__close" @tap="closeDetail">✕</text>
        </view>
        <scroll-view scroll-y class="sheet__body">
          <view v-if="detailLoading" class="state">加载中…</view>
          <view v-else-if="detail" class="dt">
            <view class="dt__top">
              <text class="dt__icon">{{ typeIcon(detail.type) }}</text>
              <view class="l-flex-1">
                <text class="dt__title">{{ detail.title }}</text>
                <text class="dt__type">{{ typeLabel(detail.type) }} · {{ statusLabel(detail.status) }}</text>
              </view>
            </view>

            <view class="dt__field" v-if="detail.detail">
              <text class="dt__label">详情</text>
              <text class="dt__value">{{ detail.detail }}</text>
            </view>
            <view class="dt__field">
              <text class="dt__label">到达</text>
              <text class="dt__value">{{ addrText(detail.to_address) }}</text>
            </view>
            <view class="dt__field" v-if="detail.from_address">
              <text class="dt__label">出发</text>
              <text class="dt__value">{{ addrText(detail.from_address) }}</text>
            </view>
            <view class="dt__field">
              <text class="dt__label">联系人</text>
              <text class="dt__value">{{ detail.contact_name }} {{ detail.contact_phone }}</text>
            </view>
            <view class="dt__field" v-if="detail.expect_time">
              <text class="dt__label">期望</text>
              <text class="dt__value">{{ detail.expect_time }}</text>
            </view>
            <view class="dt__field" v-if="detail.budget && Number(detail.budget) > 0">
              <text class="dt__label">预算</text>
              <text class="dt__value">¥{{ money(detail.budget) }}</text>
            </view>
            <view class="dt__field">
              <text class="dt__label">报酬</text>
              <text class="dt__value l-color-primary">¥{{ money(detail.pay_amount) }}（含小费 ¥{{ money(detail.tip) }}）</text>
            </view>
            <view class="dt__field" v-if="detail.user">
              <text class="dt__label">发单人</text>
              <text class="dt__value">{{ detail.user.nickname }}</text>
            </view>
            <view class="dt__field" v-if="detail.runner">
              <text class="dt__label">跑腿员</text>
              <text class="dt__value">{{ detail.runner.nickname }}</text>
            </view>
            <view class="dt__field" v-if="detail.accepted_at">
              <text class="dt__label">接单于</text>
              <text class="dt__value">{{ detail.accepted_at }}</text>
            </view>
            <view class="dt__field" v-if="detail.completed_at">
              <text class="dt__label">完成于</text>
              <text class="dt__value">{{ detail.completed_at }}</text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- ============ 评价弹层 ============ -->
    <view v-if="showReview" class="mask" @tap="closeReview">
      <view class="sheet" @tap.stop>
        <view class="sheet__head">
          <text class="sheet__title">评价订单</text>
          <text class="sheet__close" @tap="closeReview">✕</text>
        </view>
        <view class="sheet__body">
          <view class="form__item">
            <text class="form__label">打分</text>
            <view class="stars">
              <text
                v-for="n in 5"
                :key="n"
                class="stars__item"
                @tap="reviewForm.rating = n"
              >{{ n <= reviewForm.rating ? '⭐' : '☆' }}</text>
            </view>
          </view>
          <view class="form__item">
            <text class="form__label">评价内容</text>
            <textarea
              class="form__textarea"
              v-model="reviewForm.content"
              placeholder="说说这次服务怎么样（选填）"
              :maxlength="255"
            />
          </view>
          <button class="l-btn l-btn--primary l-btn--block" @tap="submitReview">提交评价</button>
        </view>
      </view>
    </view>

    <!-- ============ 发单弹层 ============ -->
    <view v-if="showPublish" class="mask" @tap="closePublish">
      <view class="sheet sheet--tall" @tap.stop>
        <view class="sheet__head">
          <text class="sheet__title">发布跑腿单</text>
          <text class="sheet__close" @tap="closePublish">✕</text>
        </view>
        <scroll-view scroll-y class="sheet__body">
          <!-- 类型三选一（大图标） -->
          <view class="form__item">
            <text class="form__label">类型</text>
            <view class="typepick">
              <view
                v-for="t in pubTypes"
                :key="t.key"
                class="typepick__item"
                :class="{ 'typepick__item--on': form.type === t.key }"
                @tap="form.type = t.key"
              >
                <text class="typepick__icon">{{ t.icon }}</text>
                <text class="typepick__label">{{ t.label }}</text>
              </view>
            </view>
          </view>

          <view class="form__item">
            <text class="form__label">标题 <text class="req">*</text></text>
            <input class="form__input" v-model="form.title" placeholder="一句话说清要帮什么" :maxlength="50" />
          </view>
          <view class="form__item">
            <text class="form__label">详情</text>
            <textarea class="form__textarea" v-model="form.detail" placeholder="补充说明（选填）" />
          </view>

          <view class="form__item">
            <text class="form__label">到达地点名 <text class="req">*</text></text>
            <input class="form__input" v-model="form.toName" placeholder="如：幸福小区" :maxlength="50" />
          </view>
          <view class="form__item">
            <text class="form__label">到达详细地址 <text class="req">*</text></text>
            <input class="form__input" v-model="form.toAddress" placeholder="如：幸福路1号3栋" :maxlength="100" />
          </view>

          <view class="form__item">
            <text class="form__label">联系人 <text class="req">*</text></text>
            <input class="form__input" v-model="form.contactName" placeholder="收件人姓名" :maxlength="20" />
          </view>
          <view class="form__item">
            <text class="form__label">联系电话 <text class="req">*</text></text>
            <input class="form__input" type="number" v-model="form.contactPhone" placeholder="手机号" :maxlength="11" />
          </view>

          <view class="form__item">
            <text class="form__label">期望时间</text>
            <input class="form__input" v-model="form.expectTime" placeholder="如 2026-06-10 18:00（选填）" />
          </view>

          <view class="form__row2">
            <view class="form__item l-flex-1" v-if="form.type === 'buy'">
              <text class="form__label">预算</text>
              <input class="form__input" type="digit" v-model="form.budget" placeholder="¥" />
            </view>
            <view class="form__item l-flex-1">
              <text class="form__label">小费</text>
              <input class="form__input" type="digit" v-model="form.tip" placeholder="¥（鼓励快接）" />
            </view>
          </view>

          <!-- 试算结果 -->
          <view class="quote" v-if="quote">
            <text class="quote__line">跑腿费 ¥{{ money(quote.fee) }} + 小费 ¥{{ money(quote.tip) }}</text>
            <text class="quote__total">应付 ¥{{ money(quote.pay_amount) }}</text>
          </view>

          <view class="form__btns">
            <button class="l-btn l-btn--plain l-flex-1" :loading="quoting" @tap="onPreview">试算</button>
            <button class="l-btn l-btn--primary l-flex-1" :loading="submitting" @tap="onCreate">确认发单</button>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import { errandApi } from '@/api/index'
import { useUserStore } from '@/stores/user'

export default {
  data() {
    return {
      activeTab: 'hall',
      tabs: [
        { key: 'hall', label: '抢单大厅' },
        { key: 'published', label: '我发布的' },
        { key: 'taken', label: '我接的' },
      ],
      loading: false,
      list: [],

      // 详情弹层
      showDetail: false,
      detailLoading: false,
      detail: null,

      // 评价弹层
      showReview: false,
      reviewTarget: null,
      reviewForm: { rating: 5, content: '' },

      // 发单弹层
      showPublish: false,
      pubTypes: [
        { key: 'buy', icon: '🛒', label: '帮买' },
        { key: 'send', icon: '📦', label: '帮送' },
        { key: 'task', icon: '📋', label: '帮办' },
      ],
      form: this.emptyForm(),
      quote: null,
      quoting: false,
      submitting: false,
    }
  },

  computed: {
    emptyText() {
      if (this.activeTab === 'hall') return '暂时没有可接的单，过会儿再来看看'
      if (this.activeTab === 'published') return '你还没有发布跑腿单，点右下角发一单吧'
      return '你还没有接单，去抢单大厅看看'
    },
  },

  onLoad() {
    this.load()
  },

  // tab 页每次显示都刷新
  onShow() {
    this.load()
  },

  methods: {
    emptyForm() {
      return {
        type: 'buy',
        title: '',
        detail: '',
        toName: '',
        toAddress: '',
        contactName: '',
        contactPhone: '',
        expectTime: '',
        budget: '',
        tip: '',
      }
    },

    // 切换分段 tab
    switchTab(key) {
      if (this.activeTab === key) return
      this.activeTab = key
      this.load()
    },

    // 拉对应 tab 的列表
    async load() {
      this.loading = true
      try {
        let data
        if (this.activeTab === 'hall') {
          data = await errandApi.hall({ page: 1, per_page: 20 })
        } else if (this.activeTab === 'published') {
          if (!this.ensureLogin()) { this.list = []; return }
          data = await errandApi.mine('published')
        } else {
          if (!this.ensureLogin()) { this.list = []; return }
          data = await errandApi.mine('taken')
        }
        this.list = (data && data.list) || []
      } catch (e) {
        this.list = []
      } finally {
        this.loading = false
      }
    },

    // 未登录拦截：提示并跳登录
    ensureLogin() {
      const u = useUserStore()
      if (!u.isLogin) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        setTimeout(() => uni.navigateTo({ url: '/pages/login/login' }), 400)
        return false
      }
      return true
    },

    // ---- 详情 ----
    async openDetail(id) {
      this.showDetail = true
      this.detailLoading = true
      this.detail = null
      try {
        this.detail = await errandApi.show(id)
      } catch (e) {
        this.showDetail = false
      } finally {
        this.detailLoading = false
      }
    },
    closeDetail() {
      this.showDetail = false
      this.detail = null
    },

    // ---- 抢单大厅：我来接 ----
    async onAccept(item) {
      if (!this.ensureLogin()) return
      try {
        await errandApi.accept(item.id)
        uni.showToast({ title: '接单成功', icon: 'success' })
        this.load()
      } catch (e) {
        // request 已 toast（如「不能接自己发的单」）
      }
    },

    // ---- 我发布的：支付 / 取消 / 评价 ----
    // 去支付：先选支付方式，再按方式付款
    // - balance：余额支付，当场成功
    // - wechat/alipay：本地未开通会被后端拒(40006)，request 自动 toast「微信支付未开启」，兜底不崩
    onPay(item) {
      const methods = [
        { label: '余额支付', value: 'balance' },
        { label: '微信支付', value: 'wechat' },
        { label: '支付宝', value: 'alipay' },
      ]
      uni.showActionSheet({
        itemList: methods.map((m) => m.label),
        success: async (res) => {
          const pay_method = methods[res.tapIndex].value
          await this.doPay(item, pay_method)
        },
      })
    },
    async doPay(item, pay_method) {
      try {
        const data = await errandApi.pay(item.id, { pay_method })
        if (data && data.paid) {
          uni.showToast({ title: '支付成功', icon: 'success' })
        } else if (data && data.pay_params) {
          // 微信/支付宝：占位提示（真机走 uni.requestPayment(data.pay_params)）
          // uni.requestPayment({ ...data.pay_params, success(){...}, fail(){...} })
          uni.showToast({ title: '请在微信内完成支付', icon: 'none' })
        }
        this.load()
      } catch (e) {
        // 微信/支付宝本地未开通 → 后端 40006，request 已 toast「微信支付未开启」，兜底不崩
      }
    },
    onCancel(item) {
      uni.showModal({
        title: '取消订单',
        content: '确定取消这单跑腿吗？',
        success: async (r) => {
          if (!r.confirm) return
          try {
            await errandApi.cancel(item.id)
            uni.showToast({ title: '已取消', icon: 'success' })
            this.load()
          } catch (e) {}
        },
      })
    },
    openReview(item) {
      this.reviewTarget = item
      this.reviewForm = { rating: 5, content: '' }
      this.showReview = true
    },
    closeReview() {
      this.showReview = false
      this.reviewTarget = null
    },
    async submitReview() {
      if (!this.reviewTarget) return
      try {
        await errandApi.review(this.reviewTarget.id, {
          rating: this.reviewForm.rating,
          content: this.reviewForm.content,
        })
        uni.showToast({ title: '评价成功', icon: 'success' })
        this.closeReview()
        this.load()
      } catch (e) {}
    },

    // ---- 我接的：开始配送 / 完成 ----
    async onStart(item) {
      try {
        await errandApi.start(item.id)
        uni.showToast({ title: '已开始配送', icon: 'success' })
        this.load()
      } catch (e) {}
    },
    async onComplete(item) {
      try {
        await errandApi.complete(item.id)
        uni.showToast({ title: '已完成', icon: 'success' })
        this.load()
      } catch (e) {}
    },

    // ---- 发单弹层 ----
    openPublish() {
      if (!this.ensureLogin()) return
      this.form = this.emptyForm()
      this.quote = null
      this.showPublish = true
    },
    closePublish() {
      this.showPublish = false
    },

    // 试算
    async onPreview() {
      this.quoting = true
      try {
        const payload = {
          distance: 3,
          tip: this.form.tip ? Number(this.form.tip) : 0,
        }
        if (this.form.expectTime) payload.expect_time = this.form.expectTime
        this.quote = await errandApi.preview(payload)
      } catch (e) {
      } finally {
        this.quoting = false
      }
    },

    // 校验并发单
    validatePublish() {
      const f = this.form
      if (!f.title.trim()) return '请填写标题'
      if (!f.toName.trim()) return '请填写到达地点名'
      if (!f.toAddress.trim()) return '请填写到达详细地址'
      if (!f.contactName.trim()) return '请填写联系人'
      if (!f.contactPhone.trim()) return '请填写联系电话'
      return ''
    },
    async onCreate() {
      const err = this.validatePublish()
      if (err) {
        uni.showToast({ title: err, icon: 'none' })
        return
      }
      this.submitting = true
      try {
        const f = this.form
        const payload = {
          type: f.type,
          title: f.title.trim(),
          to_address: { name: f.toName.trim(), address: f.toAddress.trim() },
          contact_name: f.contactName.trim(),
          contact_phone: f.contactPhone.trim(),
          distance: 3,
        }
        if (f.detail.trim()) payload.detail = f.detail.trim()
        if (f.expectTime.trim()) payload.expect_time = f.expectTime.trim()
        if (f.type === 'buy' && f.budget) payload.budget = Number(f.budget)
        if (f.tip) payload.tip = Number(f.tip)

        await errandApi.create(payload)
        uni.showToast({ title: '发单成功', icon: 'success' })
        this.showPublish = false
        // 发完跳「我发布的」并刷新
        this.activeTab = 'published'
        this.load()
      } catch (e) {
      } finally {
        this.submitting = false
      }
    },

    // ---- 展示辅助 ----
    typeIcon(t) {
      return { buy: '🛒', send: '📦', task: '📋' }[t] || '📋'
    },
    typeLabel(t) {
      return { buy: '帮买', send: '帮送', task: '帮办' }[t] || '帮办'
    },
    statusLabel(s) {
      return {
        pending: '待接单',
        accepted: '已接单',
        in_progress: '配送中',
        completed: '已完成',
        cancelled: '已取消',
      }[s] || s
    },
    statusClass(s) {
      if (s === 'completed') return 'ecard__status--done'
      if (s === 'cancelled') return 'ecard__status--cancel'
      if (s === 'pending') return 'ecard__status--pending'
      return 'ecard__status--doing'
    },
    addrText(a) {
      if (!a) return '—'
      const name = a.name || ''
      const addr = a.address || ''
      return (name + ' ' + addr).trim() || '—'
    },
    money(v) {
      if (v == null) return '0.00'
      const n = Number(v)
      return Number.isNaN(n) ? '0.00' : n.toFixed(2)
    },
  },
}
</script>

<style lang="scss" scoped>
.errand {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  display: flex;
  flex-direction: column;
}

/* 分段 tab */
.seg {
  display: flex;
  background: #fff;
  padding: 12rpx 20rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.04);
}
.seg__item {
  flex: 1;
  text-align: center;
  padding: 18rpx 0;
  border-radius: 16rpx;
}
.seg__item--on {
  background: $linli-primary-light;
}
.seg__text {
  font-size: 32rpx;
  font-weight: 600;
  color: $uni-text-color-grey;
}
.seg__item--on .seg__text {
  color: $linli-primary;
}

/* 列表 */
.list-wrap {
  flex: 1;
  height: 0;
  padding: 24rpx;
  box-sizing: border-box;
}
.cards {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  padding-bottom: 160rpx;
}

/* 跑腿卡 */
.ecard {
  background: #fff;
  border-radius: 24rpx;
  padding: 26rpx;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.ecard__head {
  display: flex;
  align-items: center;
  margin-bottom: 18rpx;
}
.ecard__icon {
  font-size: 60rpx;
  margin-right: 18rpx;
}
.ecard__title {
  display: block;
  font-size: 34rpx;
  font-weight: 700;
  color: $uni-text-color;
}
.ecard__type {
  font-size: 24rpx;
  color: $uni-text-color-grey;
}
.ecard__status {
  font-size: 24rpx;
  padding: 6rpx 16rpx;
  border-radius: 20rpx;
  flex-shrink: 0;
}
.ecard__status--pending {
  color: $linli-primary;
  background: $linli-primary-light;
}
.ecard__status--doing {
  color: #2a7fd4;
  background: #e7f1fc;
}
.ecard__status--done {
  color: $linli-secondary;
  background: $linli-secondary-light;
}
.ecard__status--cancel {
  color: $uni-text-color-grey;
  background: #f0f0f0;
}
.ecard__row {
  display: flex;
  align-items: center;
  margin-top: 10rpx;
}
.ecard__rowIcon {
  font-size: 28rpx;
  margin-right: 10rpx;
}
.ecard__rowText {
  flex: 1;
  font-size: 28rpx;
  color: #555;
}
.ecard__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 22rpx;
  padding-top: 18rpx;
  border-top: 2rpx solid #f2f2f2;
}
.ecard__pay {
  display: flex;
  align-items: baseline;
}
.ecard__payLabel {
  font-size: 26rpx;
  color: $uni-text-color-grey;
  margin-right: 8rpx;
}
.ecard__payNum {
  font-size: 48rpx;
  font-weight: 800;
  color: $uni-color-error;
}
.ecard__dist {
  font-size: 26rpx;
  color: $uni-text-color-grey;
}
.ecard__btn {
  min-width: 150rpx;
  height: 72rpx;
  line-height: 72rpx;
  text-align: center;
  border-radius: 36rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: #fff;
  margin-left: 16rpx;
  padding: 0 28rpx;
}
.ecard__btn--primary {
  background: $linli-primary;
}
.ecard__btn--secondary {
  background: $linli-secondary;
}
.ecard__btn--plain {
  background: $linli-primary-light;
  color: $linli-primary;
}

/* 状态/空态 */
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 40rpx;
  color: $uni-text-color-grey;
  font-size: 30rpx;
}
.state__emoji {
  font-size: 90rpx;
  margin-bottom: 20rpx;
}

/* 悬浮发单 */
.fab {
  position: fixed;
  right: 36rpx;
  bottom: 60rpx;
  width: 130rpx;
  height: 130rpx;
  border-radius: 50%;
  background: $linli-primary;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10rpx 24rpx rgba(255, 122, 69, 0.45);
  z-index: 20;
}
.fab__plus {
  font-size: 52rpx;
  color: #fff;
  line-height: 1;
}
.fab__text {
  font-size: 24rpx;
  color: #fff;
  font-weight: 600;
  margin-top: 2rpx;
}

/* ============ 弹层通用 ============ */
.mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 50;
  display: flex;
  align-items: flex-end;
}
.sheet {
  width: 100%;
  max-height: 78vh;
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  display: flex;
  flex-direction: column;
}
.sheet--tall {
  max-height: 90vh;
}
.sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 30rpx;
  border-bottom: 2rpx solid #f2f2f2;
}
.sheet__title {
  font-size: 36rpx;
  font-weight: 700;
  color: $uni-text-color;
}
.sheet__close {
  font-size: 40rpx;
  color: $uni-text-color-grey;
  padding: 0 10rpx;
}
.sheet__body {
  padding: 24rpx 30rpx 40rpx;
  max-height: 70vh;
}

/* 详情 */
.dt__top {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
}
.dt__icon {
  font-size: 70rpx;
  margin-right: 18rpx;
}
.dt__title {
  display: block;
  font-size: 36rpx;
  font-weight: 700;
  color: $uni-text-color;
}
.dt__type {
  font-size: 26rpx;
  color: $uni-text-color-grey;
}
.dt__field {
  display: flex;
  padding: 16rpx 0;
  border-bottom: 2rpx solid #f6f6f6;
}
.dt__label {
  width: 130rpx;
  flex-shrink: 0;
  font-size: 28rpx;
  color: $uni-text-color-grey;
}
.dt__value {
  flex: 1;
  font-size: 28rpx;
  color: $uni-text-color;
}

/* 表单 */
.form__item {
  margin-bottom: 24rpx;
}
.form__row2 {
  display: flex;
  gap: 20rpx;
}
.form__label {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  color: $uni-text-color;
  margin-bottom: 12rpx;
}
.req {
  color: $uni-color-error;
}
.form__input {
  height: 84rpx;
  background: $uni-bg-color-grey;
  border-radius: 16rpx;
  padding: 0 24rpx;
  font-size: 30rpx;
  color: $uni-text-color;
}
.form__textarea {
  width: 100%;
  height: 140rpx;
  background: $uni-bg-color-grey;
  border-radius: 16rpx;
  padding: 18rpx 24rpx;
  font-size: 30rpx;
  color: $uni-text-color;
  box-sizing: border-box;
}

/* 类型三选一 */
.typepick {
  display: flex;
  gap: 20rpx;
}
.typepick__item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx 0;
  background: $uni-bg-color-grey;
  border-radius: 20rpx;
  border: 4rpx solid transparent;
}
.typepick__item--on {
  background: $linli-primary-light;
  border-color: $linli-primary;
}
.typepick__icon {
  font-size: 56rpx;
  line-height: 1;
  margin-bottom: 10rpx;
}
.typepick__label {
  font-size: 28rpx;
  font-weight: 600;
  color: $uni-text-color;
}

/* 评分星 */
.stars {
  display: flex;
}
.stars__item {
  font-size: 56rpx;
  margin-right: 12rpx;
}

/* 试算结果 */
.quote {
  background: $linli-primary-light;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.quote__line {
  font-size: 28rpx;
  color: #a05a30;
}
.quote__total {
  font-size: 40rpx;
  font-weight: 800;
  color: $uni-color-error;
  margin-top: 8rpx;
}

.form__btns {
  display: flex;
  gap: 20rpx;
  margin-top: 10rpx;
}
</style>

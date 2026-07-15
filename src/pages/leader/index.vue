<template>
  <view class="leader">
    <!-- ============ 顶部：自提点 + 团长 ============ -->
    <view class="ld-head">
      <text class="ld-head__title">🏪 团长工作台</text>
      <view v-if="point" class="ld-point">
        <text class="ld-point__name">{{ point.name }}</text>
        <text class="ld-point__addr">📍 {{ point.address }}</text>
        <view class="ld-point__foot">
          <text class="ld-point__phone">☎ {{ point.contact_phone }}</text>
          <text class="ld-point__rate">抽佣 {{ money(point.commission_rate) }}%</text>
        </view>
      </view>
      <view v-else class="ld-point ld-point--empty">
        <text class="ld-point__addr">暂未绑定自提点</text>
      </view>
    </view>

    <!-- ============ 数据卡：今日单量 / 待核销 / 本月 / 累计佣金 ============ -->
    <view class="ld-stats">
      <view class="ld-stat">
        <text class="ld-stat__num">{{ stat.today_orders }}</text>
        <text class="ld-stat__label">今日单量</text>
      </view>
      <view class="ld-stat">
        <text class="ld-stat__num ld-stat__num--warn">{{ stat.pending_verify }}</text>
        <text class="ld-stat__label">待核销</text>
      </view>
      <view class="ld-stat">
        <text class="ld-stat__num ld-stat__num--money">¥{{ money(stat.month_commission) }}</text>
        <text class="ld-stat__label">本月佣金</text>
      </view>
      <view class="ld-stat">
        <text class="ld-stat__num ld-stat__num--money">¥{{ money(stat.total_commission) }}</text>
        <text class="ld-stat__label">累计佣金</text>
      </view>
    </view>

    <!-- ============ 核销自提 ============ -->
    <view class="ld-verify">
      <text class="ld-verify__title">📷 核销自提</text>
      <view class="ld-verify__row">
        <input
          class="ld-verify__input"
          type="number"
          maxlength="6"
          v-model="verifyCode"
          placeholder="输入 6 位自提码"
          placeholder-class="ld-ph"
        />
        <view class="ld-verify__btn" :class="{ 'ld-verify__btn--off': verifyCode.length < 6 }" @tap="doVerify">
          核销
        </view>
      </view>
    </view>

    <!-- ============ 分段 tab ============ -->
    <view class="ld-tabs">
      <view
        v-for="t in tabs"
        :key="t.key"
        class="ld-tab"
        :class="{ 'ld-tab--on': tab === t.key }"
        @tap="switchTab(t.key)"
      >
        {{ t.label }}
      </view>
    </view>

    <!-- ============ 本点订单 ============ -->
    <view v-if="tab === 'orders'" class="ld-list">
      <view v-if="orders.length === 0" class="state">
        <text class="state__emoji">📦</text>
        <text class="state__text">暂无订单</text>
      </view>
      <view v-for="o in orders" :key="o.id" class="ld-card">
        <view class="ld-card__top">
          <text class="ld-card__no">{{ o.order_no }}</text>
          <text class="ld-badge" :class="'ld-badge--' + o.status">{{ orderStatusText(o.status) }}</text>
        </view>
        <view class="ld-card__buyer">
          <text class="ld-card__name">👤 {{ o.user_nickname }}</text>
          <text class="ld-card__phone">{{ o.user_phone }}</text>
        </view>
        <view class="ld-card__goods">
          <text v-for="(it, idx) in o.items_summary" :key="idx" class="ld-card__good">
            {{ it.product_name }} {{ it.spec_name }} ×{{ it.quantity }}
          </text>
        </view>
        <view class="ld-card__foot">
          <view class="ld-card__money">
            <text class="ld-card__pay">实付 ¥{{ money(o.pay_amount) }}</text>
            <text class="ld-card__comm">佣金 ¥{{ money(o.leader_commission) }}</text>
          </view>
          <view v-if="canVerify(o)" class="ld-card__verify" @tap="verifyByCode(o.pickup_code)">
            核销 {{ o.pickup_code }}
          </view>
          <text v-else-if="o.pickup_code" class="ld-card__code">码 {{ o.pickup_code }}</text>
        </view>
      </view>
      <!-- 翻页提示：未到末页可上拉加载，到末页显示已全部加载 -->
      <view v-if="orders.length" class="ld-more">
        <text v-if="ordersLoadingMore" class="ld-more__text">加载中…</text>
        <text v-else-if="ordersPage < ordersLastPage" class="ld-more__text" @tap="loadMoreOrders">上拉加载更多</text>
        <text v-else class="ld-more__text ld-more__text--end">已全部加载（共 {{ orders.length }} 单）</text>
      </view>
    </view>

    <!-- ============ 我开的团 ============ -->
    <view v-if="tab === 'group'" class="ld-list">
      <view class="ld-open" @tap="openCreate">
        <text class="ld-open__icon">➕</text>
        <text class="ld-open__text">我要开团</text>
      </view>
      <view v-if="groupBuys.length === 0" class="state">
        <text class="state__emoji">🛒</text>
        <text class="state__text">还没开过团，点上方开团</text>
      </view>
      <view v-for="g in groupBuys" :key="g.id" class="ld-gb">
        <image class="ld-gb__img" :src="g.cover || g.product_image || '/static/placeholder.png'" mode="aspectFill" />
        <view class="ld-gb__body">
          <text class="ld-gb__title">{{ g.title }}</text>
          <view class="ld-gb__meta">
            <text class="ld-gb__price">¥{{ money(g.price_min) }}<text v-if="g.price_max > g.price_min">~{{ money(g.price_max) }}</text></text>
            <text class="ld-badge" :class="'ld-badge--' + g.status">{{ gbStatusText(g.status) }}</text>
          </view>
          <text class="ld-gb__sold">已团 {{ g.sold }} 件</text>
        </view>
      </view>
    </view>

    <!-- ============ 佣金明细 ============ -->
    <view v-if="tab === 'commission'" class="ld-list">
      <view v-if="commissions.length === 0" class="state">
        <text class="state__emoji">💰</text>
        <text class="state__text">暂无佣金记录</text>
      </view>
      <view v-for="c in commissions" :key="c.id" class="ld-comm">
        <view class="ld-comm__main">
          <text class="ld-comm__name">{{ c.user_nickname }}</text>
          <text class="ld-comm__no">{{ c.order_no }}</text>
          <text class="ld-comm__time">{{ c.picked_at || c.created_at }}</text>
        </view>
        <view class="ld-comm__amt">
          <text class="ld-comm__comm">+¥{{ money(c.leader_commission) }}</text>
          <text class="ld-comm__pay">成交 ¥{{ money(c.pay_amount) }}</text>
        </view>
      </view>
    </view>

    <!-- ============ 开团弹层 ============ -->
    <view v-if="showCreate" class="ld-mask" @tap="closeCreate">
      <view class="ld-sheet" @tap.stop>
        <view class="ld-sheet__head">
          <text class="ld-sheet__title">开团</text>
          <text class="ld-sheet__close" @tap="closeCreate">✕</text>
        </view>
        <scroll-view scroll-y class="ld-sheet__body">
          <!-- 第一步：选商品 -->
          <view v-if="!form.product">
            <text class="ld-sheet__tip">选择要开团的商品</text>
            <view
              v-for="p in products"
              :key="p.id"
              class="ld-prod"
              @tap="pickProduct(p)"
            >
              <image class="ld-prod__img" :src="p.cover || '/static/placeholder.png'" mode="aspectFill" />
              <view class="ld-prod__body">
                <text class="ld-prod__name">{{ p.name }}</text>
                <text class="ld-prod__seller">{{ p.seller_name }} · {{ p.skus.length }} 规格</text>
              </view>
              <text class="ld-prod__arrow">›</text>
            </view>
            <view v-if="products.length === 0" class="state">
              <text class="state__text">暂无可开团商品</text>
            </view>
          </view>

          <!-- 第二步：设团购价 -->
          <view v-else>
            <view class="ld-back" @tap="form.product = null">‹ 重选商品</view>
            <view class="ld-field">
              <text class="ld-field__label">团购标题</text>
              <input class="ld-field__input" v-model="form.title" placeholder="给这次团购起个名" />
            </view>
            <view class="ld-field ld-field--row">
              <text class="ld-field__label">履约方式</text>
              <view class="ld-switches">
                <text class="ld-chip" :class="{ 'ld-chip--on': form.allow_pickup }" @tap="form.allow_pickup = !form.allow_pickup">🏬 自提</text>
                <text class="ld-chip" :class="{ 'ld-chip--on': form.allow_delivery }" @tap="form.allow_delivery = !form.allow_delivery">🛵 配送</text>
              </view>
            </view>
            <text class="ld-sheet__tip">为每个规格设团购价</text>
            <view v-for="s in form.skus" :key="s.product_sku_id" class="ld-sku">
              <view class="ld-sku__head">
                <text class="ld-sku__spec">{{ s.spec_name }}</text>
                <text class="ld-sku__market">原价 ¥{{ money(s.market_price) }}</text>
              </view>
              <view class="ld-sku__row">
                <view class="ld-sku__cell">
                  <text class="ld-sku__lab">团购价</text>
                  <input class="ld-sku__input" type="digit" v-model="s.group_price" />
                </view>
                <view class="ld-sku__cell">
                  <text class="ld-sku__lab">库存</text>
                  <input class="ld-sku__input" type="number" v-model="s.stock" />
                </view>
                <view class="ld-sku__cell">
                  <text class="ld-sku__lab">限购(0不限)</text>
                  <input class="ld-sku__input" type="number" v-model="s.limit_per_user" />
                </view>
              </view>
            </view>
            <button class="l-btn l-btn--primary l-btn--block ld-submit" :disabled="submitting" @tap="submitCreate">
              {{ submitting ? '提交中…' : '发布开团' }}
            </button>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import { leaderApi } from '@/api/index'
import { useUserStore } from '@/stores/user'

export default {
  data() {
    return {
      point: null,
      stat: { today_orders: 0, pending_verify: 0, month_commission: 0, total_commission: 0 },
      verifyCode: '',
      tab: 'orders',
      tabs: [
        { key: 'orders', label: '本点订单' },
        { key: 'group', label: '我开的团' },
        { key: 'commission', label: '佣金明细' },
      ],
      orders: [],
      // 本点订单分页：page=已加载页码，lastPage=末页，loadingMore=正在拉下一页
      ordersPage: 1,
      ordersLastPage: 1,
      ordersLoadingMore: false,
      groupBuys: [],
      commissions: [],
      // 开团
      showCreate: false,
      products: [],
      submitting: false,
      form: { product: null, title: '', allow_pickup: true, allow_delivery: false, skus: [] },
    }
  },

  onShow() {
    // 必须登录且为团长
    const u = useUserStore()
    if (!u.isLogin) {
      uni.showModal({
        title: '提示',
        content: '请先登录团长账号',
        confirmText: '去登录',
        success: (r) => { if (r.confirm) uni.navigateTo({ url: '/pages/login/login' }) },
      })
      return
    }
    this.loadDashboard()
    this.loadTab()
  },

  // 页面触底：仅本点订单 tab 翻页累加（其余 tab 数据少不分页）
  onReachBottom() {
    if (this.tab === 'orders') this.loadMoreOrders()
  },

  methods: {
    async loadDashboard() {
      try {
        const d = await leaderApi.dashboard()
        this.point = d.pickup_point || null
        this.stat = {
          today_orders: d.today_orders || 0,
          pending_verify: d.pending_verify || 0,
          month_commission: d.month_commission || 0,
          total_commission: d.total_commission || 0,
        }
      } catch (e) {
        // request 已 toast
      }
    },

    switchTab(key) {
      if (this.tab === key) return
      this.tab = key
      // 切 tab 重置订单分页状态，避免别的 tab 触底误翻页
      if (key === 'orders') {
        this.ordersPage = 1
        this.ordersLastPage = 1
      }
      this.loadTab()
    },

    loadTab() {
      if (this.tab === 'orders') this.loadOrders()
      else if (this.tab === 'group') this.loadGroupBuys()
      else if (this.tab === 'commission') this.loadCommissions()
    },

    // 加载本点订单第 1 页（刷新/进页/核销后重拉都从头来）
    async loadOrders() {
      this.ordersPage = 1
      this.ordersLastPage = 1
      try {
        const d = await leaderApi.orders({ page: 1, per_page: 10 })
        this.orders = d.list || []
        this.ordersPage = d.page || 1
        this.ordersLastPage = d.last_page || 1
      } catch (e) {
        this.orders = []
      }
    },

    // 触底加载下一页：append 累加，直到末页
    async loadMoreOrders() {
      if (this.ordersLoadingMore) return
      if (this.ordersPage >= this.ordersLastPage) return
      this.ordersLoadingMore = true
      const next = this.ordersPage + 1
      try {
        const d = await leaderApi.orders({ page: next, per_page: 10 })
        this.orders = this.orders.concat(d.list || [])
        this.ordersPage = d.page || next
        this.ordersLastPage = d.last_page || this.ordersLastPage
      } catch (e) {
        // request 已 toast，页码不前进，下次触底可重试
      } finally {
        this.ordersLoadingMore = false
      }
    },
    async loadGroupBuys() {
      try {
        const d = await leaderApi.myGroupBuys()
        this.groupBuys = d.list || []
      } catch (e) { this.groupBuys = [] }
    },
    async loadCommissions() {
      try {
        const d = await leaderApi.commission()
        this.commissions = d.list || []
      } catch (e) { this.commissions = [] }
    },

    // 顶部输入框核销
    doVerify() {
      const code = (this.verifyCode || '').trim()
      if (code.length < 6) {
        uni.showToast({ title: '请输入 6 位自提码', icon: 'none' })
        return
      }
      this.verifyByCode(code)
    },
    // 通用核销
    async verifyByCode(code) {
      try {
        await leaderApi.verify({ pickup_code: code })
        uni.showToast({ title: '核销成功', icon: 'success' })
        this.verifyCode = ''
        this.loadDashboard()
        this.loadOrders()
      } catch (e) {
        // request 已 toast（码错/已核销等）
      }
    },
    // 自提单且未核销（已支付/已到货）才显示核销
    canVerify(o) {
      return o.fulfillment_type === 'pickup' && ['paid', 'arrived'].includes(o.status) && o.pickup_code
    },

    // ===== 开团 =====
    async openCreate() {
      this.showCreate = true
      this.form = { product: null, title: '', allow_pickup: true, allow_delivery: false, skus: [] }
      try {
        const d = await leaderApi.availableProducts()
        this.products = d.list || []
      } catch (e) { this.products = [] }
    },
    closeCreate() {
      this.showCreate = false
    },
    pickProduct(p) {
      this.form.product = p
      this.form.title = p.name
      // 团购价默认原价 9 折
      this.form.skus = (p.skus || []).map((s) => ({
        product_sku_id: s.product_sku_id,
        spec_name: s.spec_name,
        market_price: s.market_price,
        group_price: (Number(s.market_price) * 0.9).toFixed(2),
        stock: s.stock,
        limit_per_user: 0,
      }))
    },
    async submitCreate() {
      if (!this.form.title.trim()) return uni.showToast({ title: '请填团购标题', icon: 'none' })
      if (!this.form.allow_pickup && !this.form.allow_delivery) return uni.showToast({ title: '至少选一种履约', icon: 'none' })
      this.submitting = true
      try {
        const payload = {
          product_id: this.form.product.id,
          title: this.form.title.trim(),
          allow_pickup: this.form.allow_pickup,
          allow_delivery: this.form.allow_delivery,
          skus: this.form.skus.map((s) => ({
            product_sku_id: s.product_sku_id,
            group_price: Number(s.group_price),
            stock: Number(s.stock) || 0,
            limit_per_user: Number(s.limit_per_user) || 0,
          })),
        }
        const created = await leaderApi.createGroupBuy(payload)
        // 创建成功直接发布；publish 若失败由 request 自动 toast 真实原因并 reject（不再静默吞错误）
        if (created && created.id) {
          await leaderApi.publish(created.id)
        }
        uni.showToast({ title: '开团成功', icon: 'success' })
        this.showCreate = false
        this.tab = 'group'
        this.loadGroupBuys()
        this.loadDashboard()
      } catch (e) {
        // request 已 toast
      } finally {
        this.submitting = false
      }
    },

    // ===== 文案 / 工具 =====
    money(v) {
      const n = Number(v)
      return Number.isNaN(n) ? '0.00' : n.toFixed(2)
    },
    orderStatusText(s) {
      return {
        pending_pay: '待付款', paid: '待自提', delivering: '配送中',
        arrived: '待自提', picked: '已自提', completed: '已完成',
        cancelled: '已取消', refunded: '已退款',
      }[s] || s
    },
    gbStatusText(s) {
      return { draft: '草稿', active: '进行中', closed: '已截单', finished: '已结束', cancelled: '已取消' }[s] || s
    },
  },
}
</script>

<style lang="scss" scoped>
.leader {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  padding-bottom: 40rpx;
}

/* 顶部 */
.ld-head {
  background: linear-gradient(135deg, #52b788 0%, #74c69d 100%);
  padding: 40rpx 36rpx 34rpx;
}
.ld-head__title {
  display: block;
  color: #fff;
  font-size: 42rpx;
  font-weight: 800;
  margin-bottom: 22rpx;
}
.ld-point {
  background: rgba(255, 255, 255, 0.18);
  border-radius: 22rpx;
  padding: 24rpx 26rpx;
}
.ld-point--empty {
  text-align: center;
}
.ld-point__name {
  display: block;
  color: #fff;
  font-size: 34rpx;
  font-weight: 700;
}
.ld-point__addr {
  display: block;
  color: rgba(255, 255, 255, 0.92);
  font-size: 26rpx;
  margin-top: 10rpx;
}
.ld-point__foot {
  display: flex;
  justify-content: space-between;
  margin-top: 14rpx;
}
.ld-point__phone,
.ld-point__rate {
  color: #fff;
  font-size: 26rpx;
}

/* 数据卡 */
.ld-stats {
  display: flex;
  margin: -20rpx 28rpx 0;
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx 0;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.06);
}
.ld-stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.ld-stat__num {
  font-size: 40rpx;
  font-weight: 800;
  color: #2b2b2b;
}
.ld-stat__num--warn {
  color: #ff7a45;
}
.ld-stat__num--money {
  color: #e5484d;
  font-size: 34rpx;
}
.ld-stat__label {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 10rpx;
}

/* 核销 */
.ld-verify {
  margin: 26rpx 28rpx 0;
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.ld-verify__title {
  font-size: 32rpx;
  font-weight: 700;
  color: #2b2b2b;
}
.ld-verify__row {
  display: flex;
  align-items: center;
  margin-top: 22rpx;
  gap: 20rpx;
}
.ld-verify__input {
  flex: 1;
  height: 88rpx;
  background: $uni-bg-color-grey;
  border-radius: 16rpx;
  padding: 0 26rpx;
  font-size: 40rpx;
  letter-spacing: 8rpx;
  font-weight: 700;
}
.ld-ph {
  font-size: 28rpx;
  letter-spacing: 0;
  color: #b0b0b0;
  font-weight: 400;
}
.ld-verify__btn {
  width: 160rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  background: $linli-secondary;
  color: #fff;
  font-size: 32rpx;
  font-weight: 700;
  border-radius: 16rpx;
}
.ld-verify__btn--off {
  background: #c8c8c8;
}

/* tab */
.ld-tabs {
  display: flex;
  margin: 28rpx 28rpx 0;
  background: #fff;
  border-radius: 18rpx;
  padding: 8rpx;
}
.ld-tab {
  flex: 1;
  text-align: center;
  height: 72rpx;
  line-height: 72rpx;
  font-size: 28rpx;
  color: #8a8a8a;
  border-radius: 14rpx;
}
.ld-tab--on {
  background: $linli-secondary;
  color: #fff;
  font-weight: 700;
}

/* 列表通用 */
.ld-list {
  padding: 24rpx 28rpx 0;
}
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 90rpx 0;
  color: #8a8a8a;
  font-size: 28rpx;
}
.state__emoji {
  font-size: 90rpx;
  margin-bottom: 18rpx;
}

/* 翻页提示 */
.ld-more {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28rpx 0 36rpx;
}
.ld-more__text {
  font-size: 26rpx;
  color: $linli-secondary;
}
.ld-more__text--end {
  color: #b0b0b0;
}

/* 订单卡 */
.ld-card {
  background: #fff;
  border-radius: 22rpx;
  padding: 26rpx;
  margin-bottom: 22rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.05);
}
.ld-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.ld-card__no {
  font-size: 26rpx;
  color: #8a8a8a;
}
.ld-badge {
  font-size: 24rpx;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  background: #eef1f4;
  color: #5a6573;
}
.ld-badge--paid,
.ld-badge--arrived {
  background: #fff1ea;
  color: #ff7a45;
}
.ld-badge--picked,
.ld-badge--completed,
.ld-badge--active {
  background: #e6f4ec;
  color: #2f9e6b;
}
.ld-badge--cancelled,
.ld-badge--refunded {
  background: #f4f4f4;
  color: #9a9a9a;
}
.ld-card__buyer {
  display: flex;
  justify-content: space-between;
  margin-top: 16rpx;
}
.ld-card__name {
  font-size: 30rpx;
  font-weight: 600;
  color: #2b2b2b;
}
.ld-card__phone {
  font-size: 26rpx;
  color: #8a8a8a;
}
.ld-card__goods {
  margin: 14rpx 0;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}
.ld-card__good {
  font-size: 27rpx;
  color: #555;
}
.ld-card__foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8rpx;
}
.ld-card__money {
  display: flex;
  flex-direction: column;
}
.ld-card__pay {
  font-size: 30rpx;
  font-weight: 700;
  color: #e5484d;
}
.ld-card__comm {
  font-size: 24rpx;
  color: #2f9e6b;
  margin-top: 4rpx;
}
.ld-card__verify {
  background: $linli-secondary;
  color: #fff;
  font-size: 28rpx;
  font-weight: 700;
  padding: 14rpx 28rpx;
  border-radius: 30rpx;
}
.ld-card__code {
  font-size: 28rpx;
  color: #8a8a8a;
}

/* 我开的团 */
.ld-open {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 2rpx dashed $linli-secondary;
  border-radius: 22rpx;
  padding: 28rpx;
  margin-bottom: 22rpx;
}
.ld-open__icon {
  font-size: 36rpx;
  margin-right: 12rpx;
}
.ld-open__text {
  font-size: 32rpx;
  font-weight: 700;
  color: $linli-secondary;
}
.ld-gb {
  display: flex;
  background: #fff;
  border-radius: 22rpx;
  overflow: hidden;
  margin-bottom: 22rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.05);
}
.ld-gb__img {
  width: 180rpx;
  height: 180rpx;
  flex-shrink: 0;
  background: #f0f0f0;
}
.ld-gb__body {
  flex: 1;
  min-width: 0;
  padding: 22rpx;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.ld-gb__title {
  font-size: 32rpx;
  font-weight: 600;
  color: #2b2b2b;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.ld-gb__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ld-gb__price {
  font-size: 34rpx;
  font-weight: 700;
  color: #e5484d;
}
.ld-gb__sold {
  font-size: 24rpx;
  color: #8a8a8a;
}

/* 佣金明细 */
.ld-comm {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx 26rpx;
  margin-bottom: 18rpx;
  box-shadow: 0 4rpx 14rpx rgba(0, 0, 0, 0.04);
}
.ld-comm__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.ld-comm__name {
  font-size: 30rpx;
  font-weight: 600;
  color: #2b2b2b;
}
.ld-comm__no {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 6rpx;
}
.ld-comm__time {
  font-size: 22rpx;
  color: #b0b0b0;
  margin-top: 4rpx;
}
.ld-comm__amt {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.ld-comm__comm {
  font-size: 34rpx;
  font-weight: 800;
  color: #2f9e6b;
}
.ld-comm__pay {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 4rpx;
}

/* 开团弹层 */
.ld-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 100;
  display: flex;
  align-items: flex-end;
}
.ld-sheet {
  width: 100%;
  max-height: 84vh;
  background: $uni-bg-color-grey;
  border-radius: 28rpx 28rpx 0 0;
  display: flex;
  flex-direction: column;
}
.ld-sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  background: #fff;
  border-radius: 28rpx 28rpx 0 0;
}
.ld-sheet__title {
  font-size: 34rpx;
  font-weight: 700;
}
.ld-sheet__close {
  font-size: 40rpx;
  color: #8a8a8a;
}
.ld-sheet__body {
  flex: 1;
  padding: 24rpx 28rpx 40rpx;
}
.ld-sheet__tip {
  display: block;
  font-size: 28rpx;
  color: #8a8a8a;
  margin: 10rpx 0 18rpx;
}

/* 选商品 */
.ld-prod {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 20rpx;
  padding: 20rpx;
  margin-bottom: 18rpx;
}
.ld-prod__img {
  width: 110rpx;
  height: 110rpx;
  border-radius: 14rpx;
  background: #f0f0f0;
  flex-shrink: 0;
}
.ld-prod__body {
  flex: 1;
  min-width: 0;
  margin-left: 22rpx;
}
.ld-prod__name {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: #2b2b2b;
}
.ld-prod__seller {
  display: block;
  font-size: 26rpx;
  color: #8a8a8a;
  margin-top: 8rpx;
}
.ld-prod__arrow {
  font-size: 44rpx;
  color: #c8c8c8;
}

/* 设价 */
.ld-back {
  font-size: 30rpx;
  color: $linli-secondary;
  margin-bottom: 16rpx;
}
.ld-field {
  background: #fff;
  border-radius: 18rpx;
  padding: 24rpx;
  margin-bottom: 18rpx;
}
.ld-field--row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ld-field__label {
  font-size: 28rpx;
  color: #555;
  font-weight: 600;
}
.ld-field__input {
  margin-top: 14rpx;
  height: 72rpx;
  background: $uni-bg-color-grey;
  border-radius: 12rpx;
  padding: 0 20rpx;
  font-size: 30rpx;
}
.ld-switches {
  display: flex;
  gap: 16rpx;
}
.ld-chip {
  font-size: 28rpx;
  padding: 12rpx 26rpx;
  border-radius: 30rpx;
  background: $uni-bg-color-grey;
  color: #8a8a8a;
}
.ld-chip--on {
  background: $linli-secondary-light;
  color: $linli-secondary;
  font-weight: 700;
}
.ld-sku {
  background: #fff;
  border-radius: 18rpx;
  padding: 22rpx;
  margin-bottom: 18rpx;
}
.ld-sku__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.ld-sku__spec {
  font-size: 30rpx;
  font-weight: 700;
  color: #2b2b2b;
}
.ld-sku__market {
  font-size: 26rpx;
  color: #8a8a8a;
}
.ld-sku__row {
  display: flex;
  gap: 16rpx;
  margin-top: 18rpx;
}
.ld-sku__cell {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.ld-sku__lab {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-bottom: 8rpx;
}
.ld-sku__input {
  height: 72rpx;
  background: $uni-bg-color-grey;
  border-radius: 12rpx;
  padding: 0 18rpx;
  font-size: 30rpx;
  font-weight: 600;
  text-align: center;
}
.ld-submit {
  margin-top: 16rpx;
}
</style>

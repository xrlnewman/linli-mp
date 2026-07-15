<template>
  <view class="comp">
    <!-- 顶部分段 tab：广场 / 我发起 / 我参加 -->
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

    <!-- 广场：类型筛选 -->
    <scroll-view v-if="activeTab === 'plaza'" scroll-x class="filter" :show-scrollbar="false">
      <view class="filter__inner">
        <view
          v-for="f in typeFilters"
          :key="f.key"
          class="filter__item"
          :class="{ 'filter__item--on': curType === f.key }"
          @tap="onFilter(f.key)"
        >
          <text class="filter__icon">{{ f.icon }}</text>
          <text class="filter__label">{{ f.label }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 列表 -->
    <scroll-view scroll-y class="list-wrap">
      <view v-if="loading" class="state">加载中…</view>

      <view v-else-if="list.length === 0" class="state">
        <text class="state__emoji">🧑‍🤝‍🧑</text>
        <text class="state__text">{{ emptyText }}</text>
      </view>

      <view v-else class="cards">
        <view
          v-for="item in list"
          :key="item.id"
          class="ccard"
          @tap="openDetail(item.id)"
        >
          <view class="ccard__head">
            <text class="ccard__icon">{{ typeIcon(item.type) }}</text>
            <view class="l-flex-1">
              <text class="ccard__title">{{ item.title }}</text>
              <text class="ccard__type">{{ typeLabel(item.type) }}</text>
            </view>
            <text class="ccard__status" :class="statusClass(item.status)">{{ statusLabel(item.status) }}</text>
          </view>

          <view class="ccard__row" v-if="item.location_name">
            <text class="ccard__rowIcon">📍</text>
            <text class="ccard__rowText">{{ item.location_name }}</text>
          </view>
          <view class="ccard__row" v-if="item.start_at">
            <text class="ccard__rowIcon">🕐</text>
            <text class="ccard__rowText">{{ item.start_at }}</text>
          </view>

          <view class="ccard__foot">
            <view class="ccard__tags">
              <text class="ccard__people">👥 {{ item.joined_count }}/{{ peopleCap(item.max_people) }}</text>
              <text class="ccard__cost" :class="costClass(item.cost_type)">{{ costLabel(item) }}</text>
            </view>
            <view
              v-if="activeTab === 'plaza'"
              class="ccard__btn ccard__btn--primary"
              @tap.stop="onJoin(item)"
            >报名</view>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 悬浮：发起搭子 -->
    <view class="fab" @tap="openCreate">
      <text class="fab__plus">＋</text>
      <text class="fab__text">发起</text>
    </view>

    <!-- ============ 详情弹层 ============ -->
    <view v-if="showDetail" class="mask" @tap="closeDetail">
      <view class="sheet sheet--tall" @tap.stop>
        <view class="sheet__head">
          <text class="sheet__title">活动详情</text>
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

            <view class="dt__field" v-if="detail.description">
              <text class="dt__label">说明</text>
              <text class="dt__value">{{ detail.description }}</text>
            </view>
            <view class="dt__field" v-if="detail.location">
              <text class="dt__label">地点</text>
              <text class="dt__value">{{ addrText(detail.location) }}</text>
            </view>
            <view class="dt__field" v-if="detail.start_at">
              <text class="dt__label">开始</text>
              <text class="dt__value">{{ detail.start_at }}</text>
            </view>
            <view class="dt__field" v-if="detail.deadline">
              <text class="dt__label">报名截止</text>
              <text class="dt__value">{{ detail.deadline }}</text>
            </view>
            <view class="dt__field">
              <text class="dt__label">人数</text>
              <text class="dt__value">{{ detail.joined_count }}/{{ peopleCap(detail.max_people) }}</text>
            </view>
            <view class="dt__field">
              <text class="dt__label">费用</text>
              <text class="dt__value">{{ costLabel(detail) }}</text>
            </view>
            <view class="dt__field" v-if="detail.contact">
              <text class="dt__label">联系方式</text>
              <text class="dt__value">{{ detail.contact }}</text>
            </view>
            <view class="dt__field" v-if="detail.user">
              <text class="dt__label">发起人</text>
              <text class="dt__value">{{ detail.user.nickname }}</text>
            </view>

            <!-- 已报名成员 -->
            <view class="dt__section">
              <text class="dt__secTitle">已报名（{{ (detail.participants || []).length }}）</text>
              <view class="ppl">
                <text
                  v-for="p in detail.participants"
                  :key="p.id"
                  class="ppl__item"
                >{{ p.user ? p.user.nickname : '邻居' }}</text>
                <text v-if="!detail.participants || detail.participants.length === 0" class="l-text-muted">还没有人报名</text>
              </view>
            </view>

            <!-- 留言 -->
            <view class="dt__section">
              <text class="dt__secTitle">留言（{{ (detail.comments || []).length }}）</text>
              <view v-if="detail.comments && detail.comments.length" class="cmt">
                <view v-for="c in detail.comments" :key="c.id" class="cmt__item">
                  <text class="cmt__name">{{ c.user ? c.user.nickname : '邻居' }}</text>
                  <text class="cmt__content">{{ c.content }}</text>
                  <text class="cmt__time">{{ c.created_at }}</text>
                </view>
              </view>
              <text v-else class="l-text-muted">还没有留言，来说两句</text>
            </view>
          </view>
        </scroll-view>

        <!-- 底部操作条：报名/退出 + 关闭(发起人) + 留言（按后端 is_owner / is_joined / joinable 三态渲染） -->
        <view v-if="detail" class="dt__bar">
          <input class="dt__cmtInput" v-model="commentText" placeholder="说点什么…" :maxlength="200" />
          <view class="dt__cmtSend" @tap="onComment">发送</view>

          <!-- 发起人：关闭报名 -->
          <view
            v-if="detail.is_owner && (detail.status === 'open' || detail.status === 'full')"
            class="dt__act dt__act--plain"
            @tap="onClose"
          >关闭报名</view>
          <!-- 已报名：退出 -->
          <view
            v-else-if="!detail.is_owner && detail.is_joined"
            class="dt__act dt__act--plain"
            @tap="onQuit"
          >退出</view>
          <!-- 可报名：报名 -->
          <view
            v-else-if="!detail.is_owner && detail.status === 'open' && detail.joinable"
            class="dt__act dt__act--primary"
            @tap="onJoinDetail"
          >报名</view>
          <!-- 其余（满员 / 已结束 / 已关闭）：禁用 + 状态文案 -->
          <view v-else class="dt__act dt__act--disabled">{{ detailDisabledText(detail) }}</view>
        </view>
      </view>
    </view>

    <!-- ============ 发起弹层 ============ -->
    <view v-if="showCreate" class="mask" @tap="closeCreate">
      <view class="sheet sheet--tall" @tap.stop>
        <view class="sheet__head">
          <text class="sheet__title">发起搭子</text>
          <text class="sheet__close" @tap="closeCreate">✕</text>
        </view>
        <scroll-view scroll-y class="sheet__body">
          <view class="form__item">
            <text class="form__label">类型</text>
            <view class="typepick">
              <view
                v-for="t in createTypes"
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
            <input class="form__input" v-model="form.title" placeholder="一句话说清约什么" :maxlength="50" />
          </view>
          <view class="form__item">
            <text class="form__label">说明</text>
            <textarea class="form__textarea" v-model="form.description" placeholder="补充说明（选填）" />
          </view>

          <view class="form__item">
            <text class="form__label">地点名</text>
            <input class="form__input" v-model="form.locName" placeholder="如：镇文化广场" :maxlength="50" />
          </view>
          <view class="form__item">
            <text class="form__label">详细地址</text>
            <input class="form__input" v-model="form.locAddress" placeholder="如：人民路1号（选填）" :maxlength="100" />
          </view>

          <view class="form__item">
            <text class="form__label">开始时间 <text class="req">*</text></text>
            <input class="form__input" v-model="form.startAt" placeholder="如 2026-06-10 18:00" />
          </view>
          <view class="form__item">
            <text class="form__label">报名截止</text>
            <input class="form__input" v-model="form.deadline" placeholder="如 2026-06-10 12:00（选填）" />
          </view>

          <view class="form__row2">
            <view class="form__item l-flex-1">
              <text class="form__label">人数上限</text>
              <input class="form__input" type="number" v-model="form.maxPeople" placeholder="0=不限" />
            </view>
            <view class="form__item l-flex-1">
              <text class="form__label">费用类型</text>
              <view class="costpick">
                <text
                  v-for="c in costTypes"
                  :key="c.key"
                  class="costpick__item"
                  :class="{ 'costpick__item--on': form.costType === c.key }"
                  @tap="form.costType = c.key"
                >{{ c.label }}</text>
              </view>
            </view>
          </view>

          <view class="form__item" v-if="form.costType === 'paid'">
            <text class="form__label">费用金额</text>
            <input class="form__input" type="digit" v-model="form.fee" placeholder="¥" />
          </view>

          <view class="form__item">
            <text class="form__label">联系方式</text>
            <input class="form__input" v-model="form.contact" placeholder="微信/电话（选填）" :maxlength="50" />
          </view>

          <button class="l-btn l-btn--primary l-btn--block" :loading="submitting" @tap="onCreateSubmit">确认发起</button>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import { companionApi } from '@/api/index'
import { useUserStore } from '@/stores/user'

export default {
  data() {
    return {
      activeTab: 'plaza',
      tabs: [
        { key: 'plaza', label: '广场' },
        { key: 'created', label: '我发起' },
        { key: 'joined', label: '我参加' },
      ],
      // 广场类型筛选（含「全部」）
      typeFilters: [
        { key: '', icon: '🌈', label: '全部' },
        { key: 'sport', icon: '🏀', label: '运动' },
        { key: 'meal', icon: '🍚', label: '饭搭' },
        { key: 'kid', icon: '🧒', label: '遛娃' },
        { key: 'shop', icon: '🛍️', label: '逛街' },
        { key: 'carpool', icon: '🚗', label: '拼车' },
        { key: 'errand', icon: '🚶', label: '结伴' },
        { key: 'other', icon: '✨', label: '其他' },
      ],
      curType: '',
      loading: false,
      list: [],

      // 详情
      showDetail: false,
      detailLoading: false,
      detail: null,
      commentText: '',

      // 发起
      showCreate: false,
      createTypes: [
        { key: 'sport', icon: '🏀', label: '运动' },
        { key: 'meal', icon: '🍚', label: '饭搭' },
        { key: 'kid', icon: '🧒', label: '遛娃' },
        { key: 'shop', icon: '🛍️', label: '逛街' },
        { key: 'carpool', icon: '🚗', label: '拼车' },
        { key: 'errand', icon: '🚶', label: '结伴' },
        { key: 'other', icon: '✨', label: '其他' },
      ],
      costTypes: [
        { key: 'free', label: '免费' },
        { key: 'aa', label: 'AA' },
        { key: 'paid', label: '收费' },
      ],
      form: this.emptyForm(),
      submitting: false,
    }
  },

  computed: {
    emptyText() {
      if (this.activeTab === 'plaza') return '这一类暂时没有活动，换个类型或发起一个'
      if (this.activeTab === 'created') return '你还没有发起活动，点右下角发起一个吧'
      return '你还没有参加活动，去广场看看'
    },
  },

  onLoad() {
    this.load()
  },

  onShow() {
    this.load()
  },

  methods: {
    emptyForm() {
      return {
        type: 'sport',
        title: '',
        description: '',
        locName: '',
        locAddress: '',
        startAt: '',
        deadline: '',
        maxPeople: '',
        costType: 'free',
        fee: '',
        contact: '',
      }
    },

    switchTab(key) {
      if (this.activeTab === key) return
      this.activeTab = key
      this.load()
    },

    onFilter(key) {
      if (this.curType === key) return
      this.curType = key
      this.load()
    },

    async load() {
      this.loading = true
      try {
        let data
        if (this.activeTab === 'plaza') {
          const p = { page: 1, per_page: 20 }
          if (this.curType) p.type = this.curType
          data = await companionApi.list(p)
        } else if (this.activeTab === 'created') {
          if (!this.ensureLogin()) { this.list = []; return }
          data = await companionApi.myCreated()
        } else {
          if (!this.ensureLogin()) { this.list = []; return }
          data = await companionApi.myJoined()
        }
        this.list = (data && data.list) || []
      } catch (e) {
        this.list = []
      } finally {
        this.loading = false
      }
    },

    ensureLogin() {
      const u = useUserStore()
      if (!u.isLogin) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        setTimeout(() => uni.navigateTo({ url: '/pages/login/login' }), 400)
        return false
      }
      return true
    },

    // 详情主操作不可用时的文案（满员 / 已结束 / 已关闭）
    detailDisabledText(d) {
      if (!d) return '不可报名'
      if (d.status === 'full') return '已满员'
      if (d.status === 'finished') return '已结束'
      if (d.status === 'closed') return '已停止报名'
      return '不可报名'
    },

    // ---- 详情 ----
    async openDetail(id) {
      this.showDetail = true
      this.detailLoading = true
      this.detail = null
      this.commentText = ''
      try {
        this.detail = await companionApi.show(id)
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
    // 刷新详情（操作后回显成员/状态）
    async reloadDetail() {
      if (!this.detail) return
      try {
        this.detail = await companionApi.show(this.detail.id)
      } catch (e) {}
    },

    // ---- 报名（卡片） ----
    async onJoin(item) {
      if (!this.ensureLogin()) return
      try {
        await companionApi.join(item.id)
        uni.showToast({ title: '报名成功', icon: 'success' })
        this.load()
      } catch (e) {
        // request 已 toast（满员/已报名/不能报名自己的等后端拦）
      }
    },

    // ---- 详情内操作 ----
    async onJoinDetail() {
      if (!this.ensureLogin()) return
      try {
        await companionApi.join(this.detail.id)
        uni.showToast({ title: '报名成功', icon: 'success' })
        await this.reloadDetail()
        this.load()
      } catch (e) {}
    },
    onQuit() {
      uni.showModal({
        title: '退出活动',
        content: '确定退出这个活动吗？',
        success: async (r) => {
          if (!r.confirm) return
          try {
            await companionApi.quit(this.detail.id)
            uni.showToast({ title: '已退出', icon: 'success' })
            await this.reloadDetail()
            this.load()
          } catch (e) {}
        },
      })
    },
    onClose() {
      uni.showModal({
        title: '关闭报名',
        content: '关闭后其他人将无法再报名，确定吗？',
        success: async (r) => {
          if (!r.confirm) return
          try {
            await companionApi.close(this.detail.id)
            uni.showToast({ title: '已关闭报名', icon: 'success' })
            await this.reloadDetail()
            this.load()
          } catch (e) {}
        },
      })
    },
    async onComment() {
      const txt = this.commentText.trim()
      if (!txt) {
        uni.showToast({ title: '请输入留言', icon: 'none' })
        return
      }
      if (!this.ensureLogin()) return
      try {
        await companionApi.comment(this.detail.id, { content: txt })
        uni.showToast({ title: '留言成功', icon: 'success' })
        this.commentText = ''
        await this.reloadDetail()
      } catch (e) {}
    },

    // ---- 发起 ----
    openCreate() {
      if (!this.ensureLogin()) return
      this.form = this.emptyForm()
      this.showCreate = true
    },
    closeCreate() {
      this.showCreate = false
    },
    validateCreate() {
      const f = this.form
      if (!f.title.trim()) return '请填写标题'
      if (!f.startAt.trim()) return '请填写开始时间'
      return ''
    },
    async onCreateSubmit() {
      const err = this.validateCreate()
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
          start_at: f.startAt.trim(),
          cost_type: f.costType,
        }
        if (f.description.trim()) payload.description = f.description.trim()
        if (f.locName.trim() || f.locAddress.trim()) {
          payload.location = { name: f.locName.trim(), address: f.locAddress.trim() }
        }
        if (f.deadline.trim()) payload.deadline = f.deadline.trim()
        if (f.maxPeople !== '' && f.maxPeople != null) payload.max_people = Number(f.maxPeople)
        if (f.costType === 'paid' && f.fee) payload.fee = Number(f.fee)
        if (f.contact.trim()) payload.contact = f.contact.trim()

        await companionApi.create(payload)
        uni.showToast({ title: '发起成功', icon: 'success' })
        this.showCreate = false
        // 发完跳「我发起」并刷新
        this.activeTab = 'created'
        this.load()
      } catch (e) {
      } finally {
        this.submitting = false
      }
    },

    // ---- 展示辅助 ----
    typeIcon(t) {
      return {
        sport: '🏀', meal: '🍚', kid: '🧒', shop: '🛍️',
        carpool: '🚗', errand: '🚶', other: '✨',
      }[t] || '✨'
    },
    typeLabel(t) {
      return {
        sport: '运动', meal: '饭搭', kid: '遛娃', shop: '逛街',
        carpool: '拼车', errand: '结伴', other: '其他',
      }[t] || '其他'
    },
    statusLabel(s) {
      return { open: '报名中', full: '已满员', finished: '已结束', closed: '已关闭' }[s] || s
    },
    statusClass(s) {
      if (s === 'open') return 'ccard__status--open'
      if (s === 'full') return 'ccard__status--full'
      return 'ccard__status--off'
    },
    peopleCap(n) {
      return !n || Number(n) === 0 ? '不限' : n
    },
    costLabel(item) {
      if (item.cost_type === 'free') return '免费'
      if (item.cost_type === 'aa') return 'AA'
      return '¥' + this.money(item.fee)
    },
    costClass(t) {
      if (t === 'free') return 'ccard__cost--free'
      if (t === 'aa') return 'ccard__cost--aa'
      return 'ccard__cost--paid'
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
.comp {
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
  background: $linli-secondary-light;
}
.seg__text {
  font-size: 32rpx;
  font-weight: 600;
  color: $uni-text-color-grey;
}
.seg__item--on .seg__text {
  color: $linli-secondary;
}

/* 类型筛选 */
.filter {
  background: #fff;
  white-space: nowrap;
  padding: 14rpx 0;
}
.filter__inner {
  display: inline-flex;
  padding: 0 20rpx;
}
.filter__item {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  margin-right: 28rpx;
}
.filter__icon {
  font-size: 44rpx;
  line-height: 1;
  margin-bottom: 6rpx;
}
.filter__label {
  font-size: 24rpx;
  color: $uni-text-color-grey;
}
.filter__item--on .filter__label {
  color: $linli-secondary;
  font-weight: 700;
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

/* 搭子卡 */
.ccard {
  background: #fff;
  border-radius: 24rpx;
  padding: 26rpx;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.ccard__head {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}
.ccard__icon {
  font-size: 60rpx;
  margin-right: 18rpx;
}
.ccard__title {
  display: block;
  font-size: 34rpx;
  font-weight: 700;
  color: $uni-text-color;
}
.ccard__type {
  font-size: 24rpx;
  color: $uni-text-color-grey;
}
.ccard__status {
  font-size: 24rpx;
  padding: 6rpx 16rpx;
  border-radius: 20rpx;
  flex-shrink: 0;
}
.ccard__status--open {
  color: $linli-secondary;
  background: $linli-secondary-light;
}
.ccard__status--full {
  color: $linli-primary;
  background: $linli-primary-light;
}
.ccard__status--off {
  color: $uni-text-color-grey;
  background: #f0f0f0;
}
.ccard__row {
  display: flex;
  align-items: center;
  margin-top: 10rpx;
}
.ccard__rowIcon {
  font-size: 28rpx;
  margin-right: 10rpx;
}
.ccard__rowText {
  flex: 1;
  font-size: 28rpx;
  color: #555;
}
.ccard__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 22rpx;
  padding-top: 18rpx;
  border-top: 2rpx solid #f2f2f2;
}
.ccard__tags {
  display: flex;
  align-items: center;
}
.ccard__people {
  font-size: 30rpx;
  font-weight: 700;
  color: $uni-text-color;
  margin-right: 16rpx;
}
.ccard__cost {
  font-size: 26rpx;
  padding: 6rpx 16rpx;
  border-radius: 16rpx;
}
.ccard__cost--free {
  color: $linli-secondary;
  background: $linli-secondary-light;
}
.ccard__cost--aa {
  color: #b8860b;
  background: #fff6e0;
}
.ccard__cost--paid {
  color: $uni-color-error;
  background: #fdeaea;
}
.ccard__btn {
  min-width: 150rpx;
  height: 72rpx;
  line-height: 72rpx;
  text-align: center;
  border-radius: 36rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: #fff;
  padding: 0 28rpx;
}
.ccard__btn--primary {
  background: $linli-secondary;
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

/* 悬浮发起 */
.fab {
  position: fixed;
  right: 36rpx;
  bottom: 60rpx;
  width: 130rpx;
  height: 130rpx;
  border-radius: 50%;
  background: $linli-secondary;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10rpx 24rpx rgba(82, 183, 136, 0.45);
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

/* ============ 弹层 ============ */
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
  flex: 1;
  padding: 24rpx 30rpx 40rpx;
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
  width: 150rpx;
  flex-shrink: 0;
  font-size: 28rpx;
  color: $uni-text-color-grey;
}
.dt__value {
  flex: 1;
  font-size: 28rpx;
  color: $uni-text-color;
}
.dt__section {
  margin-top: 24rpx;
}
.dt__secTitle {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: $uni-text-color;
  margin-bottom: 14rpx;
}
.ppl {
  display: flex;
  flex-wrap: wrap;
}
.ppl__item {
  font-size: 26rpx;
  color: $linli-secondary;
  background: $linli-secondary-light;
  padding: 8rpx 20rpx;
  border-radius: 24rpx;
  margin: 0 14rpx 14rpx 0;
}
.cmt__item {
  padding: 16rpx 0;
  border-bottom: 2rpx solid #f6f6f6;
}
.cmt__name {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: $linli-secondary;
}
.cmt__content {
  display: block;
  font-size: 30rpx;
  color: $uni-text-color;
  margin: 6rpx 0;
}
.cmt__time {
  font-size: 22rpx;
  color: $uni-text-color-placeholder;
}

/* 详情底部操作条 */
.dt__bar {
  display: flex;
  align-items: center;
  padding: 18rpx 24rpx;
  border-top: 2rpx solid #f2f2f2;
  background: #fff;
}
.dt__cmtInput {
  flex: 1;
  height: 76rpx;
  background: $uni-bg-color-grey;
  border-radius: 38rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
}
.dt__cmtSend {
  flex-shrink: 0;
  font-size: 30rpx;
  font-weight: 700;
  color: $linli-secondary;
  padding: 0 20rpx;
}
.dt__act {
  flex-shrink: 0;
  min-width: 130rpx;
  height: 76rpx;
  line-height: 76rpx;
  text-align: center;
  border-radius: 38rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: #fff;
  padding: 0 24rpx;
  margin-left: 12rpx;
}
.dt__act--primary {
  background: $linli-secondary;
}
.dt__act--plain {
  background: $linli-secondary-light;
  color: $linli-secondary;
}
.dt__act--disabled {
  background: $uni-text-color-disable;
}

/* 表单（与跑腿页一致风格） */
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

/* 类型三选/多选 */
.typepick {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.typepick__item {
  width: calc((100% - 48rpx) / 4);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 18rpx 0;
  background: $uni-bg-color-grey;
  border-radius: 18rpx;
  border: 4rpx solid transparent;
  box-sizing: border-box;
}
.typepick__item--on {
  background: $linli-secondary-light;
  border-color: $linli-secondary;
}
.typepick__icon {
  font-size: 48rpx;
  line-height: 1;
  margin-bottom: 8rpx;
}
.typepick__label {
  font-size: 24rpx;
  font-weight: 600;
  color: $uni-text-color;
}

/* 费用类型选择 */
.costpick {
  display: flex;
  gap: 12rpx;
}
.costpick__item {
  flex: 1;
  height: 84rpx;
  line-height: 84rpx;
  text-align: center;
  background: $uni-bg-color-grey;
  border-radius: 16rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: $uni-text-color-grey;
  border: 4rpx solid transparent;
}
.costpick__item--on {
  background: $linli-secondary-light;
  border-color: $linli-secondary;
  color: $linli-secondary;
}
</style>

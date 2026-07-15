<template>
  <view class="gbl">
    <!-- 顶部标题条：橙色主题延伸 -->
    <view class="gbl-top">
      <text class="gbl-top__title">🛒 社区团购</text>
      <text class="gbl-top__sub">街坊邻居一起拼，省钱又新鲜</text>
    </view>

    <!-- 首屏加载中 -->
    <view v-if="loading && list.length === 0" class="state">
      <text class="state__emoji">⏳</text>
      <text class="state__text">加载中…</text>
    </view>

    <!-- 空态 -->
    <view v-else-if="!loading && list.length === 0" class="state">
      <text class="state__emoji">🛒</text>
      <text class="state__text">暂时没有团购，过会儿再来看看</text>
    </view>

    <!-- 团购卡列表 -->
    <view v-else class="gb-list">
      <view
        v-for="gb in list"
        :key="gb.id"
        class="gb-card"
        @tap="goDetail(gb.id)"
      >
        <image class="gb-card__img" :src="coverOf(gb)" mode="aspectFill" />
        <view class="gb-card__body">
          <text class="gb-card__title">{{ gb.title }}</text>

          <!-- 履约小标签 -->
          <view class="gb-card__tags">
            <text v-if="gb.allow_pickup" class="gb-tag gb-tag--pickup">🏬 自提</text>
            <text v-if="gb.allow_delivery" class="gb-tag gb-tag--deliver">🛵 配送</text>
          </view>

          <!-- 团购价：橙标签 + 大号红价 -->
          <view class="gb-card__meta">
            <text class="gb-card__priceLabel">团购价</text>
            <text class="gb-card__price">
              ¥<text class="gb-card__priceNum">{{ fmtPrice(gb.min_group_price) }}</text>
              <text class="gb-card__unit" v-if="gb.unit">/{{ gb.unit }}</text>
            </text>
          </view>

          <view class="gb-card__foot">
            <view class="gb-card__counts">
              <text class="gb-card__remain">剩 {{ gb.remaining }} 份</text>
              <text class="gb-card__sold">已团 {{ gb.sold }}</text>
            </view>
            <view class="gb-card__btn">去拼团</view>
          </view>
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
</template>

<script>
import { groupBuyApi } from '@/api/index'

export default {
  data() {
    return {
      list: [],
      page: 1,
      perPage: 10,
      lastPage: 1,
      total: 0,
      loading: false, // 首屏 / 重载
      loadingMore: false, // 上拉翻页
    }
  },

  onLoad() {
    this.loadFirst()
  },

  // 下拉刷新：重载第一页
  onPullDownRefresh() {
    this.loadFirst().finally(() => uni.stopPullDownRefresh())
  },

  // 上拉触底：翻页累加
  onReachBottom() {
    this.loadMore()
  },

  methods: {
    // 首屏 / 刷新：重置到第一页
    async loadFirst() {
      this.loading = true
      try {
        const data = await groupBuyApi.list({ page: 1, per_page: this.perPage })
        this.list = data.list || []
        this.page = data.page || 1
        this.lastPage = data.last_page || 1
        this.total = data.total || 0
      } catch (e) {
        // request 已 toast，兜底留空
        this.list = []
      } finally {
        this.loading = false
      }
    },

    // 上拉加载下一页，累加到 list
    async loadMore() {
      // 已到末页 / 正在加载 则不再请求
      if (this.loadingMore || this.loading) return
      if (this.page >= this.lastPage) return

      this.loadingMore = true
      try {
        const next = this.page + 1
        const data = await groupBuyApi.list({ page: next, per_page: this.perPage })
        this.list = this.list.concat(data.list || [])
        this.page = data.page || next
        this.lastPage = data.last_page || this.lastPage
        this.total = data.total || this.total
      } catch (e) {
        // 失败不动 page，下次可重试
      } finally {
        this.loadingMore = false
      }
    },

    goDetail(id) {
      uni.navigateTo({ url: `/pages/group-buy/detail?id=${id}` })
    },

    coverOf(gb) {
      return gb.cover || '/static/placeholder.png'
    },
    // 后端金额是字符串，渲染前转两位小数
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
.gbl {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  padding-bottom: 40rpx;
}

/* 顶部条 */
.gbl-top {
  background: linear-gradient(135deg, #ff7a45 0%, #ff9a45 100%);
  padding: 30rpx 28rpx 36rpx;
}
.gbl-top__title {
  display: block;
  color: #fff;
  font-size: 42rpx;
  font-weight: 700;
}
.gbl-top__sub {
  display: block;
  color: rgba(255, 255, 255, 0.9);
  font-size: 28rpx;
  margin-top: 10rpx;
}

/* 状态 */
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 0;
  color: #8a8a8a;
  font-size: 30rpx;
}
.state__emoji {
  font-size: 100rpx;
  margin-bottom: 20rpx;
}

/* 团购卡列表 */
.gb-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  padding: 28rpx;
}
.gb-card {
  display: flex;
  background: #fff;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.gb-card__img {
  width: 230rpx;
  height: 230rpx;
  flex-shrink: 0;
  background: #f0f0f0;
}
.gb-card__body {
  flex: 1;
  min-width: 0;
  padding: 22rpx 24rpx;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.gb-card__title {
  font-size: 34rpx;
  font-weight: 600;
  color: #2b2b2b;
  /* 两行截断 */
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.gb-card__tags {
  display: flex;
  gap: 12rpx;
  margin-top: 8rpx;
}
.gb-tag {
  font-size: 22rpx;
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
}
.gb-tag--pickup {
  color: #52b788;
  background: #e9f7ef;
}
.gb-tag--deliver {
  color: #ff7a45;
  background: #fff1ea;
}
.gb-card__meta {
  display: flex;
  align-items: baseline;
  margin: 10rpx 0;
}
.gb-card__priceLabel {
  font-size: 24rpx;
  color: #fff;
  background: #ff7a45;
  border-radius: 8rpx;
  padding: 2rpx 12rpx;
  margin-right: 14rpx;
}
.gb-card__price {
  color: #e5484d;
  font-size: 30rpx;
  font-weight: 700;
}
.gb-card__priceNum {
  font-size: 48rpx;
}
.gb-card__unit {
  font-size: 26rpx;
  color: #8a8a8a;
  font-weight: 400;
}
.gb-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.gb-card__counts {
  display: flex;
  flex-direction: column;
}
.gb-card__remain {
  font-size: 26rpx;
  color: #e5484d;
}
.gb-card__sold {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 4rpx;
}
.gb-card__btn {
  background: #ff7a45;
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
  padding: 16rpx 36rpx;
  border-radius: 36rpx;
}

/* 翻页提示 */
.loadmore {
  text-align: center;
  color: #b0b0b0;
  font-size: 26rpx;
  padding: 10rpx 0 30rpx;
}
</style>

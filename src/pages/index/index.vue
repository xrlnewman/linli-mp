<template>
  <view class="home">
    <!-- 顶部：定位 + 搜索（大字、留白多，方便点） -->
    <view class="home-top">
      <view class="home-loc" @tap="onLocation">
        <text class="home-loc__pin">📍</text>
        <text class="home-loc__text">{{ locationText }}</text>
        <text class="home-loc__arrow">▾</text>
      </view>
      <view class="home-search" @tap="goSearch">
        <text class="home-search__icon">🔍</text>
        <text class="home-search__ph">搜一搜 想买的东西</text>
      </view>
    </view>

    <!-- 四大入口：大图标卡，少文字、高对比 -->
    <view class="entry">
      <view
        v-for="item in entries"
        :key="item.key"
        class="entry__item"
        :style="{ background: item.bg }"
        @tap="onEntry(item)"
      >
        <text class="entry__icon">{{ item.icon }}</text>
        <text class="entry__label">{{ item.label }}</text>
      </view>
    </view>

    <!-- 进行中团购 -->
    <view class="section">
      <view class="section__head">
        <text class="section__title">🔥 正在团</text>
        <text class="section__more" @tap="goGroupBuyList">全部 ›</text>
      </view>

      <!-- 加载中 -->
      <view v-if="loading" class="state">加载中…</view>

      <!-- 空态 -->
      <view v-else-if="groupBuys.length === 0" class="state">
        <text class="state__emoji">🛒</text>
        <text class="state__text">暂时没有团购，过会儿再来看看</text>
      </view>

      <!-- 团购卡列表 -->
      <view v-else class="gb-list">
        <view
          v-for="gb in groupBuys"
          :key="gb.id"
          class="gb-card"
          @tap="goGroupBuyDetail(gb.id)"
        >
          <image class="gb-card__img" :src="coverOf(gb)" mode="aspectFill" />
          <view class="gb-card__body">
            <text class="gb-card__title">{{ gb.title }}</text>
            <view class="gb-card__meta">
              <text class="gb-card__priceLabel">团购价</text>
              <text class="gb-card__price">
                ¥<text class="gb-card__priceNum">{{ fmtPrice(gb.min_group_price) }}</text>
                <text class="gb-card__unit" v-if="gb.unit">/{{ gb.unit }}</text>
              </text>
            </view>
            <view class="gb-card__foot">
              <text class="gb-card__remain">剩 {{ gb.remaining }} 份</text>
              <view class="gb-card__btn">去拼团</view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { homeApi } from '@/api/index'

export default {
  data() {
    return {
      locationText: '附近社区',
      loading: true,
      banners: [],
      categories: [],
      groupBuys: [],
      // 四大入口（大图标卡）。color 用温暖色块，高对比
      entries: [
        { key: 'groupbuy', icon: '🛒', label: '社区团购', bg: '#fff1ea', url: '/pages/group-buy/list' },
        { key: 'errand', icon: '🛵', label: '帮我跑腿', bg: '#e9f7ef', tab: '/pages/errand/index' },
        { key: 'companion', icon: '🧑‍🤝‍🧑', label: '找个搭子', bg: '#fff6e0', tab: '/pages/companion/index' },
        { key: 'leader', icon: '🏪', label: '我是团长', bg: '#eaf3ff', url: '/pages/leader/index' },
      ],
    }
  },

  onLoad() {
    this.loadHome()
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadHome().finally(() => uni.stopPullDownRefresh())
  },

  methods: {
    // 拉首页聚合数据
    async loadHome() {
      this.loading = true
      try {
        const data = await homeApi.index()
        this.banners = data.banners || []
        this.categories = data.categories || []
        this.groupBuys = data.group_buys || []
      } catch (e) {
        // request 已 toast，这里兜底留空
        this.groupBuys = []
      } finally {
        this.loading = false
      }
    },

    // 入口点击：tab 页用 switchTab，普通页用 navigateTo
    onEntry(item) {
      if (item.tab) {
        uni.switchTab({ url: item.tab })
      } else if (item.url) {
        uni.navigateTo({ url: item.url })
      }
    },

    // 定位「附近社区」：
    // - 小程序(MP-WEIXIN)：uni.chooseLocation 让用户选点，回填地名
    // - H5/其它：uni.getLocation 取坐标兜底；失败则切到「附近社区」并轻提示（不报建设中）
    onLocation() {
      // #ifdef MP-WEIXIN
      uni.chooseLocation({
        success: (res) => {
          // res.name 优先（POI 名），无则用地址
          const name = res.name || res.address
          if (name) this.locationText = name
        },
        fail: () => {
          // 用户取消或未授权：用 getLocation 再兜底一次
          this.fallbackLocate()
        },
      })
      // #endif
      // #ifndef MP-WEIXIN
      this.fallbackLocate()
      // #endif
    },
    // 取经纬度兜底：成功则展示坐标定位，失败则切「附近社区」轻提示
    fallbackLocate() {
      uni.getLocation({
        type: 'gcj02',
        success: (res) => {
          this.locationText = `当前位置 (${res.latitude.toFixed(3)}, ${res.longitude.toFixed(3)})`
          uni.showToast({ title: '已定位到当前位置', icon: 'none' })
        },
        fail: () => {
          this.locationText = '附近社区'
          uni.showToast({ title: '已切换到附近社区', icon: 'none' })
        },
      })
    },
    goSearch() {
      // 点搜索框 → 跳团购列表（团购列表即商品搜索入口）
      uni.navigateTo({ url: '/pages/group-buy/list' })
    },
    goGroupBuyList() {
      uni.navigateTo({ url: '/pages/group-buy/list' })
    },
    goGroupBuyDetail(id) {
      uni.navigateTo({ url: `/pages/group-buy/detail?id=${id}` })
    },

    // 封面回退：无图给个占位灰图
    coverOf(gb) {
      return gb.cover || '/static/placeholder.png'
    },
    // 价格分转元展示（后端若已是元则原样）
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
.home {
  min-height: 100vh;
  background: $uni-bg-color-grey;
  padding-bottom: 40rpx;
}

/* 顶部条：橙色主题延伸 */
.home-top {
  background: linear-gradient(135deg, #ff7a45 0%, #ff9a45 100%);
  padding: 24rpx 28rpx 36rpx;
}
.home-loc {
  display: flex;
  align-items: center;
  margin-bottom: 22rpx;
}
.home-loc__pin {
  font-size: 34rpx;
  margin-right: 6rpx;
}
.home-loc__text {
  color: #fff;
  font-size: 34rpx;
  font-weight: 600;
}
.home-loc__arrow {
  color: #fff;
  font-size: 26rpx;
  margin-left: 6rpx;
}
.home-search {
  display: flex;
  align-items: center;
  height: 80rpx;
  background: #fff;
  border-radius: 40rpx;
  padding: 0 28rpx;
}
.home-search__icon {
  font-size: 32rpx;
  margin-right: 12rpx;
}
.home-search__ph {
  color: #b0b0b0;
  font-size: 30rpx;
}

/* 四大入口 */
.entry {
  display: flex;
  justify-content: space-between;
  padding: 28rpx;
  gap: 20rpx;
}
.entry__item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 170rpx;
  border-radius: 28rpx;
  box-shadow: 0 6rpx 16rpx rgba(0, 0, 0, 0.05);
}
.entry__icon {
  font-size: 64rpx;
  line-height: 1;
  margin-bottom: 14rpx;
}
.entry__label {
  font-size: 26rpx;
  font-weight: 600;
  color: #2b2b2b;
}

/* 区块 */
.section {
  padding: 0 28rpx;
}
.section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 8rpx 0 22rpx;
}
.section__title {
  font-size: 38rpx;
  font-weight: 700;
  color: #2b2b2b;
}
.section__more {
  font-size: 28rpx;
  color: #8a8a8a;
}

/* 状态 */
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
  color: #8a8a8a;
  font-size: 30rpx;
}
.state__emoji {
  font-size: 90rpx;
  margin-bottom: 20rpx;
}

/* 团购卡 */
.gb-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.gb-card {
  display: flex;
  background: #fff;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.05);
}
.gb-card__img {
  width: 220rpx;
  height: 220rpx;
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
.gb-card__remain {
  font-size: 26rpx;
  color: #8a8a8a;
}
.gb-card__btn {
  background: #ff7a45;
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;
  padding: 12rpx 30rpx;
  border-radius: 32rpx;
}
</style>

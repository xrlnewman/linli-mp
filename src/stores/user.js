/**
 * 用户登录态 store（pinia）
 * - token：JWT，持久化到 storage（key: linli_token）
 * - info：用户资料，持久化到 storage（key: linli_user）
 */
import { defineStore } from 'pinia'
import { authApi } from '@/api/index'

const TOKEN_KEY = 'linli_token'
const USER_KEY = 'linli_user'

export const useUserStore = defineStore('user', {
  state: () => ({
    // 初始化时从 storage 读，保证刷新/重进小程序仍保持登录
    token: uni.getStorageSync(TOKEN_KEY) || '',
    info: uni.getStorageSync(USER_KEY) || null,
  }),

  getters: {
    // 是否已登录
    isLogin: (state) => !!state.token,
  },

  actions: {
    /**
     * 微信登录：拿 code 换 token + 用户资料
     * 本地后端 mock：任意 code 即可登录
     */
    async wechatLogin(code) {
      const data = await authApi.wechatLogin(code)
      // 后端返回 {token, user}
      this.token = data.token || ''
      this.info = data.user || null
      uni.setStorageSync(TOKEN_KEY, this.token)
      uni.setStorageSync(USER_KEY, this.info)
      return data
    },

    /**
     * 直接写入用户资料（如更新个人信息后回填）
     */
    setUser(user) {
      this.info = user || null
      uni.setStorageSync(USER_KEY, this.info)
    },

    /**
     * 退出登录：清 state + storage
     */
    logout() {
      this.token = ''
      this.info = null
      uni.removeStorageSync(TOKEN_KEY)
      uni.removeStorageSync(USER_KEY)
    },
  },
})

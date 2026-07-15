/**
 * 网络请求封装：把 uni.request 包装成 Promise
 * - 自动拼接 BASE_URL + /api
 * - 自动从 storage 取 token，加 Authorization: Bearer
 * - 解析后端响应信封 {code,message,data}：code===0 返回 data，否则 toast + reject
 * - HTTP 401：清登录态并跳登录页
 */

// 后端基地址：优先取环境变量 VITE_API_BASE，否则用本地默认
const BASE_URL = (import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8001') + '/api'

// token 在 storage 里的 key（与 stores/user.js 保持一致）
const TOKEN_KEY = 'linli_token'

// 防止 401 时重复跳转登录页
let isRedirectingToLogin = false

/**
 * 发起请求
 * @param {Object} options - { url, method, data, header }
 * @returns {Promise} - resolve(data) / reject(err)
 */
function request(options = {}) {
  return new Promise((resolve, reject) => {
    // 取 token（storage 同步读取，简单可靠）
    const token = uni.getStorageSync(TOKEN_KEY)

    // 组装请求头
    const header = {
      'Content-Type': 'application/json',
      ...(options.header || {}),
    }
    if (token) {
      header['Authorization'] = 'Bearer ' + token
    }

    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header,
      success: (res) => {
        const statusCode = res.statusCode
        const body = res.data || {}

        // HTTP 401：登录态失效，清理并跳登录
        if (statusCode === 401) {
          handleUnauthorized()
          return reject(new Error('未登录或登录已过期'))
        }

        // 其他非 2xx：直接报错
        if (statusCode < 200 || statusCode >= 300) {
          const msg = body.message || `请求失败(${statusCode})`
          uni.showToast({ title: msg, icon: 'none' })
          return reject(new Error(msg))
        }

        // 解析业务信封：code===0 成功
        if (body && body.code === 0) {
          return resolve(body.data)
        }

        // 业务失败：toast 提示后 reject
        const msg = (body && body.message) || '操作失败'
        uni.showToast({ title: msg, icon: 'none' })
        return reject(body)
      },
      fail: (err) => {
        // 网络层失败（断网、超时等）
        uni.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
        reject(err)
      },
    })
  })
}

/**
 * 处理 401：清 token、清登录态、跳登录页
 */
function handleUnauthorized() {
  // 清掉本地登录态（pinia 的 token 取自同一 storage，下次读取即为空）
  uni.removeStorageSync(TOKEN_KEY)
  uni.removeStorageSync('linli_user')

  if (isRedirectingToLogin) return
  isRedirectingToLogin = true
  uni.showToast({ title: '请先登录', icon: 'none' })
  setTimeout(() => {
    uni.navigateTo({
      url: '/pages/login/login',
      complete: () => {
        isRedirectingToLogin = false
      },
    })
  }, 300)
}

// 简写方法：get / post / put
request.get = (url, data, header) => request({ url, method: 'GET', data, header })
request.post = (url, data, header) => request({ url, method: 'POST', data, header })
request.put = (url, data, header) => request({ url, method: 'PUT', data, header })

export default request

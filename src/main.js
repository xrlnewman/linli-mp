import { createSSRApp } from 'vue'
import * as Pinia from 'pinia'
import App from './App.vue'

export function createApp() {
  const app = createSSRApp(App)
  // 挂载 pinia（uni-app 推荐用 Pinia.createPinia()）
  app.use(Pinia.createPinia())
  return {
    app,
    Pinia, // 必须返回 Pinia，uni-app 内部会用到
  }
}

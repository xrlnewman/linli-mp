import { defineConfig } from 'vite'
import path from 'path'
import uni from '@dcloudio/vite-plugin-uni'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni()],
  resolve: {
    alias: {
      // 让 @ 指向 src，配合代码里的 @/utils、@/stores、@/api 等引用
      '@': path.resolve(__dirname, 'src'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // 关闭 Dart Sass legacy JS API 弃用告警的噪音（uni-cli 内部用了 legacy api）
        silenceDeprecations: ['legacy-js-api'],
      },
    },
  },
})

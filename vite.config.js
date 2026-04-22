import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { visualizer } from "rollup-plugin-visualizer";

export default defineConfig({

  
  server: {
    host: "0.0.0.0",
    open: true,
    port: 9088
  },
  // build: {
  //   sourcemap: true  // 启用源映射
  // },
  plugins: [
    visualizer(
      {
        emitFile: false,
        filename: 'analysis-chart.html', // 分析图生成的文件名
        open: true // 如果存在本地服务端口，将在打包后自动展示
      }
    ),
    vue(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  }
})  

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['quest-icon.svg'],
      manifest: {
        name: 'Schedule Quest',
        short_name: 'Schedule Quest',
        description: '공부 일정을 퀘스트처럼 완료하고 성장하는 앱',
        theme_color: '#172554',
        background_color: '#f5f7fb',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/quest-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
        ]
      }
    })
  ]
})

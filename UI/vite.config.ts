import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/v1/auth': {
        target: 'http://localhost:3002',
        changeOrigin: true,
      },
      '/v1/items': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/v1/item-batches': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/v1/analytics-reports': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/ws/chat': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        ws: true,
      },
      '/ws/items': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})

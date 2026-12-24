import { defineConfig } from 'vite'

export default defineConfig({
  // Components do not import React themselves
  esbuild: { jsx: 'automatic' },
  server: {
    port: 5174,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Saat pengembangan, permintaan /api diteruskan ke server Go.
export default defineConfig({
  plugins: [react()],
  server: { port: 5232, proxy: { '/api': 'http://127.0.0.1:8080' } },
  build: { chunkSizeWarningLimit: 900 },
})

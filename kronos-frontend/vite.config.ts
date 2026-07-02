import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: ['kronos.ljit.com.br'],
  },
  define: {
    global: 'globalThis',
  },
  // Configurar para produção
  build: {
    target: 'esnext',
    rollupOptions: {
      external: [],
    }
  }
})

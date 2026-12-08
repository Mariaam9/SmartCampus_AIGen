import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Le backend NestJS expose tout sous /api (setGlobalPrefix("api")), port 3000 par défaut.
// Le proxy évite les problèmes CORS en développement.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { '/api': { target: env.VITE_BACKEND_URL || 'http://localhost:3000', changeOrigin: true } },
    },
  }
})

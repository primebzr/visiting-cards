import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Built into ../dist and served by ../index.php (which injects <base href=".../dist/">).
// For `npm run dev`, run ../run.bat (PHP on :8002) and API calls are proxied there.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: '../dist', emptyOutDir: true },
  server: { proxy: { '/api': 'http://localhost:8002', '/uploads': 'http://localhost:8002' } },
})

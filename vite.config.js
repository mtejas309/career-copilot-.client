import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: { include: ['react-markdown', '@tanstack/react-query'] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('framer-motion')) return 'vendor-motion'
          if (id.includes('lucide-react'))  return 'vendor-icons'
          if (id.includes('node_modules/react') || id.includes('react-router-dom')) return 'vendor-react'
        },
      },
    },
  },
})

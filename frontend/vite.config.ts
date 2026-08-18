import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['framer-motion', 'lucide-react', 'react-hot-toast'],
          'vendor-utils': ['date-fns', 'clsx', 'tailwind-merge', 'axios', 'zustand'],
          'vendor-heavy': ['jspdf', 'jspdf-autotable', 'xlsx'],
          'vendor-charts': ['recharts']
        }
      }
    }
  }
})

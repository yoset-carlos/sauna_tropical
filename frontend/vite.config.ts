import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * La versión que el panel de soporte enseña y manda en el diagnóstico.
 *
 * Se lee del `package.json` y no de `process.env.npm_package_version`, que
 * llega vacío en cuanto Vite se invoca fuera de un script de npm.
 */
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// La fecha local, no `toISOString()`: compilando de noche en Perú, UTC ya va
// por el día siguiente y el panel anunciaría una versión del futuro.
const hoy = new Date()
const compilacion = [
  hoy.getFullYear(),
  String(hoy.getMonth() + 1).padStart(2, '0'),
  String(hoy.getDate()).padStart(2, '0'),
].join('-')

// https://vite.dev/config/
export default defineConfig({
  server: { allowedHosts: ['.sauna.test'] },
  plugins: [react(), tailwindcss()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMPILACION__: JSON.stringify(compilacion),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['framer-motion', 'lucide-react', 'react-hot-toast'],
          'vendor-utils': ['date-fns', 'clsx', 'axios', 'zustand'],
          'vendor-heavy': ['jspdf', 'jspdf-autotable', 'xlsx'],
          'vendor-charts': ['recharts']
        }
      }
    }
  }
})

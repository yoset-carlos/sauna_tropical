import {build} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const {output}=await build({
 configFile:false,publicDir:false,base:'./',
 plugins:[react(),tailwind(),{
  name:'demo-aislada',enforce:'pre',
  load(id){
   // Las cuatro tarjetas usan el mismo tratamiento en las dos propuestas.
   if(id.endsWith('/pages/InicioResumen.tsx')) return readFileSync(id,'utf8').replace('destacado: true','destacado: false')
   if(id.endsWith('/src/index.css')) return readFileSync(id,'utf8')
     .replace(/^@import url.*$/m,'').replaceAll('/fonts/','../public/fonts/')
     .replace('@import "tailwindcss";','@import "tailwindcss" source(none);\n@source "./pages/InicioResumen.tsx";\n@source "./components/ui";')
  },
  resolveId(id,from){
   if(from?.endsWith('/InicioResumen.tsx') && /axios.config|useTemaGrafico|exportUtils/.test(id))
     return fileURLToPath(new URL('./muestra.js',import.meta.url))
  }
 }],
 build:{write:false,assetsInlineLimit:1000000,cssCodeSplit:false,
 rollupOptions:{input:'vista.jsx',output:{format:'iife',inlineDynamicImports:true}}}
})
const css=output.find(x=>x.fileName.endsWith('.css')).source
const js=output.find(x=>x.type==='chunk').code.replace(/<\/script/gi,'<\\/script')
writeFileSync('index.html',`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sauna Tropical · Comparar paletas</title><style>${css}</style><body><div id="root"></div><script>${js}</script></body></html>`)


import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const APP_VERSION: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version

// VITE_BASE lets the same build run at the domain root (Vercel) or under /OpenFile/ (GitHub Pages).
// The repository also contains the QUBIRA portal at index.html, so build OpenFile as a second HTML entry.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(APP_VERSION) },
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util', '@imgly/background-removal', '@huggingface/transformers'] },
  worker: { format: 'es' },
  build: {
    chunkSizeWarningLimit: 4000,
    target: 'es2022',
    rollupOptions: {
      input: {
        portal: resolve(process.cwd(), 'index.html'),
        openfile: resolve(process.cwd(), 'openfile.html'),
      },
    },
  },
})

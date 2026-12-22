import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

const protoRoot = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(protoRoot, '../..')

/** Isolated Vite app. Does not change the production entry, router, or `npm run build`. */
export default defineConfig({
  root: protoRoot,
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(repoRoot, 'src'),
    },
  },
  css: {
    postcss: {
      plugins: [
        tailwindcss({ config: path.resolve(protoRoot, 'tailwind.config.js') }),
        autoprefixer(),
      ],
    },
  },
  server: {
    port: 5174,
    strictPort: true,
    fs: { allow: [repoRoot] },
  },
  preview: {
    port: 4174,
    strictPort: true,
  },
  build: {
    outDir: path.resolve(protoRoot, 'dist'),
    emptyOutDir: true,
  },
})

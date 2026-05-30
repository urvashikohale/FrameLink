import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { resolve } from 'path'

export default defineConfig({
  root: resolve(__dirname, 'src/ui'),
  publicDir: resolve(__dirname, 'public'),
  esbuild: {
    target: 'es2017',
  },
  plugins: [viteSingleFile()],
  build: {
    target: 'es2017',
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve(__dirname, 'src/ui/index.html'),
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
})

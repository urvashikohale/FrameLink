import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  esbuild: {
    target: 'es2017',
    supported: {
      'nullish-coalescing': false,
      'optional-chain': false,
    },
  },
  build: {
    target: 'es2017',
    lib: {
      entry: resolve(__dirname, 'src/main.ts'),
      formats: ['iife'],
      name: 'framelink',
      fileName: () => 'main.js',
    },
    outDir: 'dist',
    emptyOutDir: false,
    rollupOptions: {
      output: {
        extend: true,
      },
    },
  },
})

import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'

export default defineConfig({
  plugins: [
    dts({ include: ['src'], exclude: ['src/**/__tests__/**'] }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        web: resolve(import.meta.dirname, 'src/web.ts'),
        react: resolve(import.meta.dirname, 'src/react.ts'),
        vue: resolve(import.meta.dirname, 'src/vue.ts'),
        remix: resolve(import.meta.dirname, 'src/remix.ts'),
        solid: resolve(import.meta.dirname, 'src/solid.ts'),
        svelte: resolve(import.meta.dirname, 'src/svelte.ts'),
        angular: resolve(import.meta.dirname, 'src/angular.ts'),
      },
      formats: ['es'],
    },
    rolldownOptions: {
      external: ['react', 'vue', /^@remix-run\/component(\/|$)/],
    },
  },
})

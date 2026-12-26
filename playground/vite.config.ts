import { resolve } from 'node:path'
import { Features } from 'lightningcss'
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import solid from '@solidjs/vite-plugin'

const cssAlias = (name: string) => resolve(import.meta.dirname, `../packages/core/src/css/${name}.css`)

export default defineConfig({
  plugins: [svelte({ configFile: false }), solid({ include: '**/solid-*.tsx' })],
  define: {
    __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  server: { port: 3000 },
  // The first scan misses these two. Found later, they make the dev server reload every open page, also those of other
  // browser tests.
  optimizeDeps: { include: ['react/jsx-dev-runtime', '@remix-run/component/jsx-dev-runtime'] },
  // Keep native direction selectors: lowering :dir() to language selectors breaks dir="rtl" demos.
  css: {
    transformer: 'lightningcss',
    lightningcss: {
      targets: {},
      exclude: Features.DirSelector,
    },
  },
  build: {
    cssTarget: 'esnext',
    cssMinify: 'lightningcss',
  },
  resolve: {
    alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: cssAlias('$1') },
      { find: '@umstack/core/css', replacement: cssAlias('index') },
      { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../packages/core/dist/index.js') },
    ],
  },
})

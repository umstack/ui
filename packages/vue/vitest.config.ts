import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import { htmlParityCases } from '../../scripts/component-examples/parity-cases.mjs'

export default defineConfig({
  plugins: [htmlParityCases('vue', 'src/index.ts'), vue()],
  resolve: {
    alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(import.meta.dirname, '../core/src/css/$1.css') },
      { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../core/src/index.ts') },
    ],
  },
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
})

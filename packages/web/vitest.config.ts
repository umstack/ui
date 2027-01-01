import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import { cliTemplates } from '../../scripts/cli-templates.mjs'
import { htmlParityCases } from '../../scripts/component-examples/parity-cases.mjs'

export default defineConfig({
  plugins: [htmlParityCases('web', 'src/index.ts'), cliTemplates('web', 'src/index.ts')],
  resolve: {
    alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(import.meta.dirname, '../core/src/css/$1.css') },
      { find: '@umstack/core/css', replacement: resolve(import.meta.dirname, '../core/src/css/index.css') },
      { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../core/src/index.ts') },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/__tests__/**/*.test.ts'],
  },
})

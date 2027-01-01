import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import solid from '@solidjs/vite-plugin'
import { cliTemplates } from '../../scripts/cli-templates.mjs'
import { htmlParityCases } from '../../scripts/component-examples/parity-cases.mjs'

export default defineConfig({
  plugins: [htmlParityCases('solid', 'src/index.ts'), cliTemplates('solid'), solid()],
  resolve: {
    conditions: ['browser'],
    alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(import.meta.dirname, '../core/src/css/$1.css') },
      { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../core/src/index.ts') },
    ],
  },
  test: { environment: 'jsdom', include: ['tests/**/*.test.tsx'] },
})

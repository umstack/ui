import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import { vueManifestPlugin } from './scripts/vue-manifest.mjs'
import { cliTemplates } from '../../scripts/cli-templates.mjs'
import { htmlParityCases } from '../../scripts/component-examples/parity-cases.mjs'

export default defineConfig({
  plugins: [htmlParityCases('vue', 'src/index.ts'), cliTemplates('vue'), vue(), vueManifestPlugin(import.meta.dirname)],
  resolve: {
    alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(import.meta.dirname, '../core/src/css/$1.css') },
      { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../core/src/index.ts') },
    ],
  },
  // Vue compiles props from imported types, and the cache does not notice when such a type changes.
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'], fsModuleCache: false },
})

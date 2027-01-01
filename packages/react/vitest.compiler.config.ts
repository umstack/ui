import { resolve } from 'node:path'
import { transformSync } from '@babel/core'
import babelPluginReactCompiler from 'babel-plugin-react-compiler'
import { defineConfig } from 'vitest/config'
import { cliTemplates } from '../../scripts/cli-templates.mjs'
import { htmlParityCases } from '../../scripts/component-examples/parity-cases.mjs'

const reactSrcDir = resolve(import.meta.dirname, 'src')

export default defineConfig({
  plugins: [
    htmlParityCases('react', 'src/index.ts'),
    cliTemplates('react'),
    {
      name: 'umstack-react-compiler',
      enforce: 'pre',
      transform(code, id) {
        const cleanId = id.split('?')[0] ?? id
        if (!/\.tsx?$/.test(cleanId) || !cleanId.startsWith(reactSrcDir)) return null
        const result = transformSync(code, {
          filename: cleanId,
          configFile: false,
          babelrc: false,
          sourceMaps: true,
          parserOpts: { plugins: ['typescript', 'jsx'] },
          plugins: [[babelPluginReactCompiler, { target: '19' }]],
        })
        if (!result?.code) return null
        return { code: result.code, map: result.map ?? null }
      },
    },
  ],
  resolve: {
    alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(import.meta.dirname, '../core/src/css/$1.css') },
      { find: /^@umstack\/core\/testing$/, replacement: resolve(import.meta.dirname, '../core/src/testing.ts') },
      { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../core/src/index.ts') },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.tsx'],
  },
})

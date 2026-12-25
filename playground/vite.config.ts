import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { build as viteBuild, defineConfig, type Plugin } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import solid from '@solidjs/vite-plugin'

const cssAlias = (name: string) => resolve(import.meta.dirname, `../packages/core/src/css/${name}.css`)

function inlineCssEntry(entryFile: string, seen = new Set<string>()): string {
  const full = resolve(entryFile)
  if (seen.has(full)) return ''
  seen.add(full)
  const dir = dirname(full)
  const source = readFileSync(full, 'utf8')
  return source.replace(/@import\s+['"]([^'"]+)['"]\s*;/g, (_match, rel: string) => {
    const target = resolve(dir, rel)
    return inlineCssEntry(target, seen)
  })
}

function sandboxRuntimePlugin(): Plugin {
  const virtualId = 'virtual:umstack-sandbox-runtime'
  const resolvedVirtualId = `\0${virtualId}`
  let cachedModule: string | null = null

  return {
    name: 'umstack-sandbox-runtime',
    resolveId(id) {
      if (id === virtualId) return resolvedVirtualId
      return null
    },
    async load(id) {
      if (id !== resolvedVirtualId) return null
      if (cachedModule) return cachedModule

      const runtimeCss = inlineCssEntry(cssAlias('index'))
      const webEntry = resolve(import.meta.dirname, '../packages/web/dist/register.js')
      const coreEntry = resolve(import.meta.dirname, '../packages/core/dist/index.js')

      const result = await viteBuild({
        configFile: false,
        logLevel: 'silent',
        resolve: {
          alias: [{ find: /^@umstack\/core$/, replacement: coreEntry }],
        },
        build: {
          write: false,
          minify: true,
          lib: {
            entry: webEntry,
            formats: ['iife'],
            name: '__umstackSandboxWeb',
            fileName: () => 'sandbox-web.js',
          },
        },
      })

      const outputs = Array.isArray(result) ? result : [result]
      let runtimeJs = ''
      for (const out of outputs) {
        if ('output' in out) {
          const chunk = out.output.find(item => item.type === 'chunk')
          if (chunk && chunk.type === 'chunk') {
            runtimeJs = chunk.code
            break
          }
        }
      }

      cachedModule = `export const runtimeCss = ${JSON.stringify(runtimeCss)};\nexport const runtimeJs = ${JSON.stringify(runtimeJs)};\n`
      return cachedModule
    },
  }
}

export default defineConfig({
  plugins: [sandboxRuntimePlugin(), svelte({ configFile: false }), solid({ include: '**/solid-*.tsx' })],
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
  build: { cssTarget: 'esnext' },
  resolve: {
    alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: cssAlias('$1') },
      { find: '@umstack/core/css', replacement: cssAlias('index') },
      { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../packages/core/dist/index.js') },
    ],
  },
})

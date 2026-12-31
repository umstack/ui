import { resolve } from 'node:path'
import { Features } from 'lightningcss'
import { defineConfig, type Plugin } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import vue from '@vitejs/plugin-vue'
import solid from '@solidjs/vite-plugin'
import { publicDocsModules, publicDocsSources } from './public-docs'
import { buildSandboxRuntime } from './sandbox-runtime'

const cssAlias = (name: string) => resolve(import.meta.dirname, `../packages/core/src/css/${name}.css`)

/** Serves the public part of `docs/` and the release notes. The build fails when a file holds private text. */
function publicDocsPlugin(): Plugin {
  const root = resolve(import.meta.dirname, '..')
  return {
    name: 'umstack-public-docs',
    resolveId: id => id in publicDocsModules ? `\0${id}` : null,
    load(id) {
      const read = publicDocsModules[id.slice(1)]
      if (!id.startsWith('\0') || !read) return null
      for (const source of publicDocsSources(root)) this.addWatchFile(source)
      return read(root)
    },
  }
}

function sandboxRuntimePlugin(): Plugin {
  const virtualId = 'virtual:umstack-sandbox-runtime'
  let cached: string | undefined
  return {
    name: 'umstack-sandbox-runtime',
    resolveId: id => id === virtualId ? `\0${virtualId}` : null,
    async load(id) {
      if (id !== `\0${virtualId}`) return null
      if (!cached) {
        const { runtimeCss, runtimeJs } = await buildSandboxRuntime()
        cached = `export const runtimeCss = ${JSON.stringify(runtimeCss)}\nexport const runtimeJs = ${JSON.stringify(runtimeJs)}`
      }
      return cached
    },
  }
}

export default defineConfig({
  plugins: [publicDocsPlugin(), sandboxRuntimePlugin(), vue(), svelte({ configFile: false }), solid({ include: '**/solid-*.tsx' })],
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
      { find: '@umstack/core/testing', replacement: resolve(import.meta.dirname, '../packages/core/dist/testing.js') },
      { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../packages/core/dist/index.js') },
    ],
  },
})

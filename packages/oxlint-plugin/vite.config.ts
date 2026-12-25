import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { collectWorkspaceCatalog } from '../../scripts/component-catalog-source.mjs'

const catalog = collectWorkspaceCatalog()

export default defineConfig({
  define: {
    __UMSTACK_OXLINT_CATALOG__: JSON.stringify({
      components: catalog.components,
      interactiveControls: catalog.interactiveControls,
      themeTokens: catalog.themeTokens,
    }),
  },
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index',
    },
  },
})

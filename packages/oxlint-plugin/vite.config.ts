import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { collectWorkspaceCatalog } from '../../scripts/component-catalog-source.mjs'

const { interactiveControls, accentColors } = collectWorkspaceCatalog()

export default defineConfig({
  define: {
    __UMSTACK_OXLINT_CATALOG__: JSON.stringify({ interactiveControls, accentColors }),
  },
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index',
    },
  },
})

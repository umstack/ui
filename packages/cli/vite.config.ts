import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { collectWorkspaceCatalog } from '../../scripts/component-catalog-source.mjs'
import { renderVsCodeSnippetsFile } from '../../scripts/vscode-snippets.mjs'

const catalog = collectWorkspaceCatalog()
const { adapters, hooks, customElements, packages } = catalog
const snippetsJson = renderVsCodeSnippetsFile(catalog)

export default defineConfig({
  define: {
    __UMSTACK_CLI_CATALOG__: JSON.stringify({ adapters, hooks, customElements, packages }),
    __UMSTACK_VSCODE_SNIPPETS__: JSON.stringify(snippetsJson),
  },
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index',
    },
    rolldownOptions: {
      external: [/^node:/, '@babel/parser'],
    },
  },
})

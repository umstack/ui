import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { defineConfig } from 'vite'

const VIRTUAL_CSS_ID = 'virtual:umstack-cdn-css'
const RESOLVED_VIRTUAL_CSS_ID = `\0${VIRTUAL_CSS_ID}`
const coreDistCss = resolve(import.meta.dirname, '../core/dist/index.css')

function inlineCssImports(filePath: string, seen = new Set<string>()): string {
  const canonical = resolve(filePath)
  if (seen.has(canonical)) return ''
  seen.add(canonical)
  const raw = readFileSync(canonical, 'utf8')
  const baseDir = dirname(canonical)
  return raw.replace(/@import\s+['"]([^'"]+)['"]\s*;/g, (_match, specifier: string) => {
    if (!specifier.startsWith('.')) return ''
    return inlineCssImports(resolve(baseDir, specifier), seen)
  })
}

export default defineConfig({
  plugins: [
    {
      name: 'umstack-cdn-inline-css',
      enforce: 'pre',
      resolveId(id) {
        if (id === VIRTUAL_CSS_ID) return RESOLVED_VIRTUAL_CSS_ID
        if (id === '@umstack/core/css' || id.startsWith('@umstack/core/css/') || id.endsWith('.css')) {
          return `\0umstack-cdn-noop-css:${id}`
        }
        return undefined
      },
      load(id) {
        if (id === RESOLVED_VIRTUAL_CSS_ID) {
          const css = inlineCssImports(coreDistCss)
          return `export default ${JSON.stringify(css)};`
        }
        if (id.startsWith('\0umstack-cdn-noop-css:')) {
          return ''
        }
        return undefined
      },
      transform(code, id) {
        if (id.endsWith('/src/register.ts')) {
          const helper = 'function __umDefine(tag: string, ctor: CustomElementConstructor) { if (!customElements.get(tag)) customElements.define(tag, ctor) }\n'
          return {
            code: helper + code.replaceAll('customElements.define(', '__umDefine('),
            moduleSideEffects: true,
          }
        }
        return undefined
      },
    },
  ],
  build: {
    emptyOutDir: false,
    outDir: 'dist',
    minify: 'oxc',
    cssCodeSplit: false,
    lib: {
      entry: resolve(import.meta.dirname, 'src/cdn.ts'),
      name: 'Umstack',
      formats: ['iife'],
      fileName: () => 'umstack.cdn.js',
    },
    rolldownOptions: {
      external: [],
      treeshake: {
        moduleSideEffects: (id) => id.endsWith('/src/register.ts') || id.endsWith('/src/cdn.ts'),
      },
    },
  },
})

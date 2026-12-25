import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build, defineConfig, type Rolldown } from 'vite'

const VIRTUAL_CSS_ID = 'virtual:umstack-cdn-css'
const RESOLVED_VIRTUAL_CSS_ID = `\0${VIRTUAL_CSS_ID}`
const coreDistCss = resolve(import.meta.dirname, '../core/dist/index.css')

const licenseNotices = [
  // The minifier drops comments, and both licenses ask for their notice in every copy.
  ...new Set(['theme', 'preflight', 'animations'].flatMap(name =>
    readFileSync(resolve(import.meta.dirname, `../core/dist/${name}.css`), 'utf8').match(/\/\*![\s\S]*?\*\//g) ?? [])),
  '/*! Includes @internationalized/date. Copyright Adobe. Licensed under the Apache License, Version 2.0 (Apache-2.0): https://www.apache.org/licenses/LICENSE-2.0 */',
].join('\n')

async function minifiedCoreCss(): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    // `esnext` only shortens the CSS. A lower target would rewrite it, for example the direction selectors.
    build: { write: false, cssMinify: true, cssTarget: 'esnext', rolldownOptions: { input: coreDistCss } },
  })
  const { output } = result as Rolldown.RolldownOutput
  const css = output.find(item => item.type === 'asset' && item.fileName.endsWith('.css'))
  if (css?.type !== 'asset') throw new Error('The build of @umstack/core/css gave no stylesheet')
  return String(css.source)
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
      async load(id) {
        if (id === RESOLVED_VIRTUAL_CSS_ID) return `export default ${JSON.stringify(await minifiedCoreCss())};`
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
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          const chunk = bundle['umstack.cdn.js']
          if (chunk?.type !== 'chunk') throw new Error('The CDN build gave no umstack.cdn.js')
          chunk.code = `${licenseNotices}\n${chunk.code}`
          this.emitFile({
            type: 'asset',
            fileName: 'umstack.cdn.integrity.json',
            source: `${JSON.stringify({
              file: 'umstack.cdn.js',
              bytes: Buffer.byteLength(chunk.code),
              integrity: `sha384-${createHash('sha384').update(chunk.code).digest('base64')}`,
            }, null, 2)}\n`,
          })
        },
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

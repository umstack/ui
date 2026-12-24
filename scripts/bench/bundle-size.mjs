import { readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '../..')
const { build } = await import(pathToFileURL(resolve(root, 'packages/core/node_modules/vite/dist/node/index.js')).href)

function dirStats(dir, ext) {
  let total = 0
  const files = {}
  function walk(d, prefix = '') {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const full = resolve(d, entry.name)
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(full, rel)
      else if (entry.name.endsWith(ext)) {
        const size = statSync(full).size
        total += size
        files[rel] = size
      }
    }
  }
  walk(dir)
  return { total, count: Object.keys(files).length, files }
}

async function bundleEntry(label, code, aliasSourceCore) {
  const alias = aliasSourceCore
    ? [
        { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(root, 'packages/core/src/css/$1.css') },
        { find: '@umstack/core/css', replacement: resolve(root, 'packages/core/src/css/index.css') },
        { find: /^@umstack\/core$/, replacement: resolve(root, 'packages/core/src/index.ts') },
      ]
    : []
  const output = await build({
    logLevel: 'silent',
    resolve: { alias },
    build: {
      write: false,
      minify: false,
      rolldownOptions: {
        input: 'virtual:entry',
        external: ['@remix-run/component', '@remix-run/component/jsx-runtime', '@internationalized/date'],
        plugins: [
          {
            name: 'virtual-entry',
            resolveId(id) {
              if (id === 'virtual:entry') return id
            },
            load(id) {
              if (id === 'virtual:entry') return code
            },
          },
        ],
      },
    },
  })
  const chunks = Array.isArray(output) ? output.flatMap(o => o.output) : output.output
  let jsBytes = 0
  let cssBytes = 0
  let cssFiles = []
  for (const item of chunks) {
    if (item.type === 'chunk') jsBytes += Buffer.byteLength(item.code, 'utf8')
    else if (item.fileName.endsWith('.css')) {
      const len = Buffer.byteLength(typeof item.source === 'string' ? item.source : Buffer.from(item.source), 'utf8')
      cssBytes += len
      cssFiles.push({ file: item.fileName, bytes: len })
    }
  }
  return { label, jsBytes, cssBytes, cssFiles }
}

const coreJs = dirStats(resolve(root, 'packages/core/dist'), '.js')
const coreCss = dirStats(resolve(root, 'packages/core/dist'), '.css')
const webJs = dirStats(resolve(root, 'packages/web/dist'), '.js')
const remixJs = dirStats(resolve(root, 'packages/remix/dist'), '.js')

const bundles = [
  await bundleEntry('web um-button (built dist)', `import { UmButton } from '${resolve(root, 'packages/web/dist/elements/um-button.js')}'; console.log(UmButton)`, false),
  await bundleEntry('web um-button (source-aliased core)', `import { UmButton } from '${resolve(root, 'packages/web/src/elements/um-button.ts')}'; console.log(UmButton)`, true),
  await bundleEntry('remix button (built dist)', `import { Button } from '${resolve(root, 'packages/remix/dist/button.js')}'; console.log(Button)`, false),
  await bundleEntry('remix button (source-aliased core)', `import { Button } from '${resolve(root, 'packages/remix/src/button.tsx')}'; console.log(Button)`, true),
  await bundleEntry('core cls only (built dist)', `import { cls } from '${resolve(root, 'packages/core/dist/index.js')}'; console.log(cls('a', 'b'))`, false),
  await bundleEntry('core cls only (source-aliased core)', `import { cls } from '${resolve(root, 'packages/core/src/index.ts')}'; console.log(cls('a', 'b'))`, true),
]

console.log(JSON.stringify({
  distTotals: {
    coreJs: { totalBytes: coreJs.total, count: coreJs.count, indexJsBytes: coreJs.files['index.js'] },
    coreCss: { totalBytes: coreCss.total, count: coreCss.count, buttonCssBytes: coreCss.files['button.css'], indexCssBytes: coreCss.files['index.css'] },
    webJs: { totalBytes: webJs.total, count: webJs.count, umInputBytes: webJs.files['elements/um-input.js'], umButtonBytes: webJs.files['elements/um-button.js'] },
    remixJs: { totalBytes: remixJs.total, count: remixJs.count, buttonBytes: remixJs.files['button.js'], autocompleteBytes: remixJs.files['autocomplete.js'] },
  },
  singleComponentBundles: bundles,
}, null, 2))

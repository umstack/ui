import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'vite'

const root = resolve(import.meta.dirname, '..')
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const coreVersion = `^${manifest.version}`
const outDir = resolve(root, 'dist/schematics/ng-add')

mkdirSync(outDir, { recursive: true })
copyFileSync(resolve(root, 'schematics/collection.json'), resolve(root, 'dist/schematics/collection.json'))
copyFileSync(resolve(root, 'schematics/ng-add/schema.json'), resolve(outDir, 'schema.json'))

await build({
  root,
  configFile: false,
  logLevel: 'error',
  define: {
    'globalThis.__UMSTACK_ANGULAR_CORE_VERSION__': JSON.stringify(coreVersion),
  },
  build: {
    emptyOutDir: false,
    outDir,
    minify: false,
    lib: {
      entry: resolve(root, 'schematics/ng-add/index.ts'),
      formats: ['cjs'],
      fileName: () => 'index.cjs',
    },
  },
})

// Verify the emitted CJS schematic entry exists and exports `ngAdd`.
const emitted = readFileSync(resolve(outDir, 'index.cjs'), 'utf8')
if (!emitted.includes('ngAdd')) {
  throw new Error('Failed to emit ngAdd export in dist/schematics/ng-add/index.cjs')
}
writeFileSync(resolve(outDir, 'index.cjs'), emitted)

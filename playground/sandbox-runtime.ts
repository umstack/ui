import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { build } from 'vite'

const packages = resolve(import.meta.dirname, '../packages')

/** Joins a stylesheet with everything it imports: the frame has no network to load them. */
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

/** Builds the styles and the script of the live example editor from the built packages. */
export async function buildSandboxRuntime(): Promise<{ runtimeCss: string; runtimeJs: string }> {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    resolve: { alias: [{ find: /^@umstack\/core$/, replacement: resolve(packages, 'core/dist/index.js') }] },
    build: {
      write: false,
      lib: {
        // The full entry registers the elements and gives examples what they import from the package.
        entry: resolve(packages, 'web/dist/index.js'),
        formats: ['iife'],
        name: '__umstackSandboxWeb',
        fileName: () => 'sandbox-web.js',
      },
    },
  })
  const outputs = (Array.isArray(result) ? result : [result]).flatMap(item => 'output' in item ? item.output : [])
  const script = outputs.find(item => item.type === 'chunk')
  if (!script) throw new Error('The live example runtime has no script.')
  return { runtimeCss: inlineCssEntry(resolve(packages, 'core/src/css/index.css')), runtimeJs: script.code }
}

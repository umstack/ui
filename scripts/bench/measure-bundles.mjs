import { stat } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { cpus } from 'node:os'
import { basename, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { brotliCompress } from 'node:zlib'

const packages = resolve(import.meta.dirname, '../../packages')
const ENTRY = '\0umstack-size-entry'
const CORE = '@umstack/core'

/** Load a build tool from the workspace package that already depends on it. */
function requireFrom(...chain) {
  let from = createRequire(resolve(packages, chain.shift(), 'package.json'))
  while (chain.length > 1) from = createRequire(from.resolve(chain.shift()))
  return from.resolve(chain[0])
}
const load = path => import(pathToFileURL(path).href)

/** Adapters ship Svelte source and partially compiled Angular; finish both like a consumer's build does. */
const consumerCompilers = {
  async svelte() {
    const { default: { compile, compileModule } } = await load(requireFrom('svelte', 'svelte/compiler'))
    const compiled = new Map()
    return () => ({
      name: 'svelte-compiler',
      transform(code, filename) {
        const isModule = filename.endsWith('.svelte.js')
        if (!isModule && !filename.endsWith('.svelte')) return
        let result = compiled.get(filename)
        if (result === undefined) {
          const options = { filename, rootDir: packages, generate: 'client', dev: false }
          result = (isModule ? compileModule(code, options) : compile(code, options)).js.code
          compiled.set(filename, result)
        }
        return { code: result, map: null, moduleType: 'js' }
      },
    })
  },
  async '@angular/core'() {
    const babel = await load(requireFrom('angular', '@angular/compiler-cli', '@babel/core'))
    const linker = (await load(requireFrom('angular', '@angular/compiler-cli/linker/babel'))).default
    const linked = new Map()
    return () => ({
      name: 'angular-linker',
      transform(code, filename) {
        if (!code.includes('ɵɵngDeclare')) return
        let result = linked.get(filename)
        if (result === undefined) {
          result = babel.transformSync(code, { filename, configFile: false, babelrc: false, compact: false, plugins: [linker] }).code
          linked.set(filename, result)
        }
        return { code: result, map: null }
      },
    })
  },
}

const compress = promisify(brotliCompress)
const compressedSize = async parts => (await compress(Buffer.concat(parts.map(part => Buffer.from(part))))).length

async function bundle(vite, root, options, plugins = []) {
  return (await vite.build({
    root,
    configFile: false,
    envFile: false,
    publicDir: false,
    mode: 'production',
    logLevel: 'error',
    define: { ngDevMode: 'false' },
    plugins,
    build: { write: false, modulePreload: false, reportCompressedSize: false, rolldownOptions: options },
  })).output
}

async function bundleScript(vite, root, code, external, compilers) {
  const stylesheets = new Set()
  const imports = new Map()
  const output = await bundle(vite, root, {
    input: 'virtual:umstack-size-entry',
    external,
    preserveEntrySignatures: 'strict',
  }, [
    {
      name: 'umstack-size-entry',
      enforce: 'pre',
      resolveId: id => id === 'virtual:umstack-size-entry' ? ENTRY : undefined,
      load(id) {
        if (id === ENTRY) return code
        // Shared CSS has its own rows, so scripts only record which stylesheets they load.
        if (!id.endsWith('.css')) return
        stylesheets.add(id)
        return { code: '', moduleType: 'js' }
      },
      buildEnd() {
        for (const id of this.getModuleIds()) imports.set(id, this.getModuleInfo(id).importedIds)
      },
    },
    ...compilers.map(create => create()),
  ])
  const chunks = output.filter(item => item.type === 'chunk')
  const modules = chunks.flatMap(chunk => Object.entries(chunk.modules))
    .filter(([, module]) => module.renderedLength > 0).map(([id]) => id)
  return { size: await compressedSize(chunks.map(chunk => chunk.code)), modules: new Set(modules), stylesheets, imports }
}

async function mapConcurrent(items, limit, run) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await run(items[index])
    }
  }))
  return results
}

/** Public runtime entries, straight from the manifest so new components are measured without registration. */
export function runtimeEntries({ directory, manifest }) {
  return Object.entries(manifest.exports ?? {}).flatMap(([subpath, target]) => {
    if (subpath === './package.json') return []
    const file = typeof target === 'string' ? target : target.import ?? target.default
    if (!file) return []
    return [{ name: subpath === '.' ? '.' : subpath.slice(2), file: fileURLToPath(new URL(file, directory)) }]
  })
}

/** Core plus every package built on it; the CLI and MCP server are not shipped to browsers. */
export const measuredPackages = all => all.filter(({ manifest }) => manifest.name === CORE || manifest.dependencies?.[CORE])

/**
 * Measure what an application downloads for each public entry: minified, Brotli-compressed bytes.
 * Peer dependencies (the frameworks) are left out; every other dependency is counted.
 */
export async function measurePackages(targets) {
  process.env.NODE_ENV = 'production'
  const vite = await load(requireFrom('core', 'vite'))
  const jobs = []
  for (const target of targets) {
    const peers = Object.keys(target.manifest.peerDependencies ?? {})
    const external = id => peers.some(peer => id === peer || id.startsWith(`${peer}/`))
    const compilers = await Promise.all(peers.flatMap(peer => consumerCompilers[peer]?.() ?? []))
    for (const entry of runtimeEntries(target)) {
      if (!(await stat(entry.file).catch(() => null))?.isFile()) {
        throw new Error(`${target.manifest.name}/${entry.name} is not built (${entry.file}). Run \`pnpm build\` first.`)
      }
      jobs.push({ target, entry, external, compilers })
    }
  }

  const measured = await mapConcurrent(jobs, Math.min(8, cpus().length), async job => {
    const { target, entry, external, compilers } = job
    const root = fileURLToPath(target.directory)
    if (entry.file.endsWith('.css')) {
      const assets = await bundle(vite, root, { input: entry.file })
      return { ...job, size: await compressedSize(assets.filter(item => item.fileName.endsWith('.css')).map(item => item.source)) }
    }
    const from = JSON.stringify(entry.file)
    // The root row is what an application pays for the package entry before it uses anything from it.
    const code = entry.name === '.' ? `import ${from}` : `export * from ${from}`
    return { ...job, ...await bundleScript(vite, root, code, external, compilers) }
  })

  const sizes = {}
  for (const row of measured) {
    const { target, entry } = row
    const group = sizes[target.manifest.name] ??= {}
    group[entry.name] = { size: row.size }
    if (!row.modules || entry.name === '.') continue
    const siblings = measured.filter(other => other !== row && other.target === target && other.modules && other.entry.name !== '.')
    const loads = [
      ...siblings.filter(other => homeModules(other).some(id => row.modules.has(id))).map(other => other.entry.name),
      ...[...row.stylesheets].map(id => `css/${basename(id, '.css')}`),
    ]
    if (loads.length) group[entry.name].loads = loads.sort()
  }
  return sizes
}

/** The files that implement an entry: itself, or what it re-exports from its own package when it is only a facade. */
function homeModules({ target, entry, modules, imports }) {
  if (modules.has(entry.file)) return [entry.file]
  const own = fileURLToPath(target.directory)
  return (imports.get(entry.file) ?? []).filter(id => modules.has(id) && id.startsWith(own))
}

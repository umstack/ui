// Extract and compare the public API surface of all publishable workspace packages.
// Usage:
//   node scripts/api-diff.mjs --base <git-ref> [--head <git-ref>] [--markdown] [--json] [--fail-on-breaking]
//   node scripts/api-diff.mjs --snapshot [--ref <git-ref>]

import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { posix, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const repoRoot = resolve(import.meta.dirname, '..')

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
}

/**
 * Parse value and type exports from a TypeScript / JS barrel file.
 * Follows local `export * from './...'` re-exports using `readFile(relPath)`.
 */
export function extractModuleExports(filePath, readFile, visited = new Set()) {
  const normalized = posix.normalize(filePath)
  if (visited.has(normalized)) return { values: new Set(), types: new Set() }
  visited.add(normalized)

  const raw = readFile(normalized)
  if (raw == null) return { values: new Set(), types: new Set() }
  const code = stripComments(raw)
  const values = new Set()
  const types = new Set()

  // 1. Named export blocks: `export [type] { a, b as c, type d } [from '...']`
  for (const match of code.matchAll(/\bexport\s+(type\s+)?\{([^}]*)\}/g)) {
    const blockIsType = Boolean(match[1])
    const body = match[2] ?? ''
    for (const part of body.split(',')) {
      const trimmed = part.trim()
      if (!trimmed) continue
      const typePrefix = /^type\s+/.test(trimmed)
      const cleaned = trimmed.replace(/^type\s+/, '').trim()
      const alias = cleaned.split(/\s+as\s+/i)
      const exportedName = (alias[1] ?? alias[0] ?? '').trim()
      if (!exportedName || !/^[A-Za-z_$][\w$]*$/.test(exportedName)) continue
      if (blockIsType || typePrefix) types.add(exportedName)
      else values.add(exportedName)
    }
  }

  // 2. Direct declarations: `export [declare] [async] function|class|const|let|var|enum|interface|type Name`
  for (const match of code.matchAll(/\bexport\s+(?:declare\s+)?(?:async\s+)?(function|class|const|let|var|enum|interface|type)\s+([A-Za-z_$][\w$]*)/g)) {
    const kind = match[1]
    const name = match[2]
    if (kind === 'interface' || kind === 'type') types.add(name)
    else values.add(name)
  }

  // 3. Star re-exports: `export * from './foo.js'` (skip external packages)
  for (const match of code.matchAll(/\bexport\s+(type\s+)?\*\s+from\s+['"](\.[^'"]+)['"]/g)) {
    const isTypeStar = Boolean(match[1])
    const spec = match[2]
    const resolved = resolveLocalSource(normalized, spec, readFile)
    if (!resolved) continue
    const nested = extractModuleExports(resolved, readFile, visited)
    for (const t of nested.types) types.add(t)
    for (const v of nested.values) {
      if (isTypeStar) types.add(v)
      else values.add(v)
    }
  }

  return { values, types }
}

function resolveLocalSource(fromFile, spec, readFile) {
  const baseDir = posix.dirname(fromFile)
  const stripped = spec.replace(/\.(?:m?js|cjs)$/, '')
  const candidates = [
    posix.join(baseDir, spec),
    posix.join(baseDir, `${stripped}.ts`),
    posix.join(baseDir, `${stripped}.tsx`),
    posix.join(baseDir, `${stripped}.mts`),
    posix.join(baseDir, `${stripped}.js`),
    posix.join(baseDir, `${stripped}.vue`),
    posix.join(baseDir, `${stripped}.svelte`),
    posix.join(baseDir, stripped, 'index.ts'),
    posix.join(baseDir, stripped, 'index.tsx'),
  ]
  for (const candidate of candidates) {
    const norm = posix.normalize(candidate)
    if (readFile(norm) != null) return norm
  }
  return null
}

/** Extract `--um-*` custom property declarations from a CSS file. */
export function extractCssTokens(cssText) {
  const tokens = new Set()
  for (const match of stripComments(cssText).matchAll(/(--um-[a-z0-9-]+)\s*:/gi)) {
    tokens.add(match[1])
  }
  return [...tokens].sort()
}

function createWorkingTreeReader(root = repoRoot) {
  const listDir = rel => {
    try {
      return readdirSync(resolve(root, rel))
    } catch {
      return []
    }
  }
  const read = rel => {
    try {
      const abs = resolve(root, rel)
      if (!statSync(abs).isFile()) return null
      return readFileSync(abs, 'utf8')
    } catch {
      return null
    }
  }
  return { listDir, read }
}

function createGitReader(ref, root = repoRoot) {
  const raw = execFileSync('git', ['ls-tree', '-r', ref, '--', 'packages'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
  const fileSet = new Set()
  const blobsToRead = []
  for (const line of raw.trim().split('\n')) {
    if (!line) continue
    const [meta, path] = line.split('\t')
    if (!meta || !path) continue
    const [, type, sha] = meta.split(' ')
    if (type !== 'blob') continue
    fileSet.add(path)
    // Pre-filter to manifests, source files, and CSS files (skip tests, dist, snapshots).
    if (
      path.endsWith('/package.json') ||
      (path.includes('/src/') && !path.includes('__tests__') && !path.includes('/tests/') && /\.(?:ts|tsx|js|mjs|css)$/.test(path))
    ) {
      blobsToRead.push({ path, sha })
    }
  }

  const cache = new Map()
  if (blobsToRead.length > 0) {
    const input = `${blobsToRead.map(item => item.sha).join('\n')}\n`
    const out = execFileSync('git', ['cat-file', '--batch'], {
      cwd: root,
      input,
      maxBuffer: 64 * 1024 * 1024,
    })
    let offset = 0
    for (const item of blobsToRead) {
      const nl = out.indexOf(10, offset)
      if (nl === -1) break
      const header = out.subarray(offset, nl).toString('utf8')
      const parts = header.split(' ')
      const size = Number(parts[2])
      offset = nl + 1
      if (Number.isFinite(size)) {
        cache.set(item.path, out.subarray(offset, offset + size).toString('utf8'))
        offset += size + 1 // trailing LF
      }
    }
  }

  const listDir = rel => {
    const prefix = rel.endsWith('/') ? rel : `${rel}/`
    const names = new Set()
    for (const entry of fileSet) {
      if (!entry.startsWith(prefix)) continue
      const rest = entry.slice(prefix.length)
      const first = rest.split('/')[0]
      if (first) names.add(first)
    }
    return [...names].sort()
  }

  const read = rel => {
    const norm = posix.normalize(rel)
    if (!fileSet.has(norm)) return null
    if (cache.has(norm)) return cache.get(norm)
    try {
      const text = execFileSync('git', ['show', `${ref}:${norm}`], {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 8 * 1024 * 1024,
      })
      cache.set(norm, text)
      return text
    } catch {
      cache.set(norm, null)
      return null
    }
  }
  return { listDir, read }
}

function mapExportToSource(pkgDir, subpath, target) {
  const file = typeof target === 'string' ? target : target?.import ?? target?.default ?? target?.types
  if (!file || file.endsWith('.css')) return null
  const stem = file.replace(/^\.\/dist\//, '').replace(/\.(?:d\.ts|js|mjs|svelte)$/, '')
  return [
    `${pkgDir}/src/${stem}.ts`,
    `${pkgDir}/src/${stem}.tsx`,
    `${pkgDir}/src/${stem}.js`,
    `${pkgDir}/src/${subpath.replace(/^\.\//, '')}.ts`,
    `${pkgDir}/src/${subpath.replace(/^\.\//, '')}.tsx`,
  ]
}

/** Build a complete public API snapshot across every publishable package under `packages/`. */
export function collectApiSnapshot(reader) {
  const snapshot = {}
  for (const dirName of reader.listDir('packages').sort()) {
    const pkgDir = `packages/${dirName}`
    const manifestText = reader.read(`${pkgDir}/package.json`)
    if (!manifestText) continue
    const manifest = JSON.parse(manifestText)
    if (manifest.private) continue

    const exportsMap = manifest.exports ?? {}
    const subpaths = Object.keys(exportsMap).sort()
    const values = new Set()
    const types = new Set()

    // Extract root barrel plus every non-CSS exported subpath.
    const indexCandidates = [`${pkgDir}/src/index.ts`, `${pkgDir}/src/index.tsx`]
    for (const candidate of indexCandidates) {
      if (reader.read(candidate) != null) {
        const res = extractModuleExports(candidate, reader.read)
        for (const v of res.values) values.add(v)
        for (const t of res.types) types.add(t)
        break
      }
    }

    const subpathExports = {}
    for (const subpath of subpaths) {
      if (subpath === '.' || subpath === './css' || subpath.startsWith('./css/')) continue
      const candidates = mapExportToSource(pkgDir, subpath, exportsMap[subpath]) ?? []
      const found = candidates.find(c => reader.read(c) != null)
      if (!found) continue
      const res = extractModuleExports(found, reader.read)
      subpathExports[subpath] = {
        values: [...res.values].sort(),
        types: [...res.types].sort(),
      }
    }

    const cssTokens = new Set()
    if (manifest.name === '@umstack/core') {
      for (const file of reader.listDir(`${pkgDir}/src/css`)) {
        if (!file.endsWith('.css')) continue
        const css = reader.read(`${pkgDir}/src/css/${file}`)
        if (css) for (const tok of extractCssTokens(css)) cssTokens.add(tok)
      }
    }

    snapshot[manifest.name] = {
      subpaths,
      values: [...values].sort(),
      types: [...types].sort(),
      subpathExports,
      ...(cssTokens.size ? { cssTokens: [...cssTokens].sort() } : {}),
    }
  }
  return snapshot
}

/** Compare two public API snapshots and categorize breaking, added, and changed entries. */
export function diffApiSnapshots(before, after) {
  const breaking = []
  const added = []
  const changed = []

  const allPackages = new Set([...Object.keys(before), ...Object.keys(after)])
  for (const pkg of [...allPackages].sort()) {
    const prev = before[pkg]
    const next = after[pkg]

    if (!prev && next) {
      added.push({ package: pkg, kind: 'package', name: pkg })
      continue
    }
    if (prev && !next) {
      breaking.push({ package: pkg, kind: 'package', name: pkg })
      continue
    }

    const prevSubs = new Set(prev.subpaths)
    const nextSubs = new Set(next.subpaths)
    for (const sub of prevSubs) {
      if (!nextSubs.has(sub)) breaking.push({ package: pkg, kind: 'subpath', name: sub })
    }
    for (const sub of nextSubs) {
      if (!prevSubs.has(sub)) added.push({ package: pkg, kind: 'subpath', name: sub })
    }

    const prevVals = new Set(prev.values)
    const nextVals = new Set(next.values)
    const prevTypes = new Set(prev.types)
    const nextTypes = new Set(next.types)

    for (const sym of prevVals) {
      if (!nextVals.has(sym)) {
        if (nextTypes.has(sym)) changed.push({ package: pkg, kind: 'symbol', name: sym, detail: 'value -> type' })
        else breaking.push({ package: pkg, kind: 'value', name: sym })
      }
    }
    for (const sym of nextVals) {
      if (!prevVals.has(sym) && !prevTypes.has(sym)) {
        added.push({ package: pkg, kind: 'value', name: sym })
      } else if (!prevVals.has(sym) && prevTypes.has(sym)) {
        changed.push({ package: pkg, kind: 'symbol', name: sym, detail: 'type -> value' })
      }
    }
    for (const sym of prevTypes) {
      if (!nextTypes.has(sym) && !nextVals.has(sym)) {
        breaking.push({ package: pkg, kind: 'type', name: sym })
      }
    }
    for (const sym of nextTypes) {
      if (!prevTypes.has(sym) && !prevVals.has(sym)) {
        added.push({ package: pkg, kind: 'type', name: sym })
      }
    }

    // Subpath-specific symbols (such as `@umstack/core/testing`)
    const prevSubMap = prev.subpathExports ?? {}
    const nextSubMap = next.subpathExports ?? {}
    for (const sub of new Set([...Object.keys(prevSubMap), ...Object.keys(nextSubMap)])) {
      if (!prevSubs.has(sub) && nextSubs.has(sub)) {
        for (const sym of nextSubMap[sub]?.values ?? []) {
          added.push({ package: pkg, kind: 'value', name: `${sub}#${sym}` })
        }
        continue
      }
      if (prevSubs.has(sub) && !nextSubs.has(sub)) continue
      const pVals = new Set(prevSubMap[sub]?.values ?? [])
      const nVals = new Set(nextSubMap[sub]?.values ?? [])
      for (const sym of pVals) {
        if (!nVals.has(sym)) breaking.push({ package: pkg, kind: 'value', name: `${sub}#${sym}` })
      }
      for (const sym of nVals) {
        if (!pVals.has(sym)) added.push({ package: pkg, kind: 'value', name: `${sub}#${sym}` })
      }
    }

    // CSS custom properties
    const prevCss = new Set(prev.cssTokens ?? [])
    const nextCss = new Set(next.cssTokens ?? [])
    for (const tok of prevCss) {
      if (!nextCss.has(tok)) breaking.push({ package: pkg, kind: 'css-token', name: tok })
    }
    for (const tok of nextCss) {
      if (!prevCss.has(tok)) added.push({ package: pkg, kind: 'css-token', name: tok })
    }
  }

  return { breaking, added, changed }
}

/** Format a public API diff as Markdown suitable for PR summaries. */
export function formatMarkdown(diff, meta = {}) {
  const lines = ['## Public API changes']
  if (meta.base) {
    lines.push('', `Compared \`${meta.base}\` → \`${meta.head ?? 'working tree'}\`.`)
  }
  const total = diff.breaking.length + diff.changed.length + diff.added.length
  if (total === 0) {
    lines.push('', 'No public API changes detected across publishable packages.')
    return `${lines.join('\n')}\n`
  }

  const section = (title, items) => {
    if (items.length === 0) return
    lines.push('', `### ${title} (${items.length})`)
    for (const item of items) {
      const extra = item.detail ? ` (${item.detail})` : ''
      lines.push(`- \`${item.package}\` (${item.kind}): \`${item.name}\`${extra}`)
    }
  }

  section('Breaking / Removed', diff.breaking)
  section('Changed', diff.changed)
  section('Added', diff.added)
  return `${lines.join('\n')}\n`
}

function parseCliArgs(argv) {
  let base = 'HEAD'
  let head = null
  let json = false
  let snapshot = false
  let failOnBreaking = false
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--base') base = argv[++i]
    else if (arg === '--head') head = argv[++i]
    else if (arg === '--ref') base = argv[++i]
    else if (arg === '--json') json = true
    else if (arg === '--snapshot') snapshot = true
    else if (arg === '--fail-on-breaking') failOnBreaking = true
  }
  return { base, head, json, snapshot, failOnBreaking }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseCliArgs(process.argv.slice(2))
  if (opts.snapshot) {
    const reader = opts.base && opts.base !== 'working-tree'
      ? createGitReader(opts.base)
      : createWorkingTreeReader()
    console.log(JSON.stringify(collectApiSnapshot(reader), null, 2))
  } else {
    const before = collectApiSnapshot(createGitReader(opts.base))
    const after = collectApiSnapshot(opts.head ? createGitReader(opts.head) : createWorkingTreeReader())
    const diff = diffApiSnapshots(before, after)
    if (opts.json) {
      console.log(JSON.stringify(diff, null, 2))
    } else {
      process.stdout.write(formatMarkdown(diff, { base: opts.base, head: opts.head ?? 'working tree' }))
    }
    if (opts.failOnBreaking && diff.breaking.length > 0) {
      process.exitCode = 1
    }
  }
}

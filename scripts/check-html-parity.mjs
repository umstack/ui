// Verify that all seven adapters are wired to the shared HTML parity contract
// and that every component in `playground/src/registry.ts` is either covered
// by `packages/core/test-support/html-parity.ts` or explicitly listed with a reason
// in `scripts/html-parity-exceptions.json`.
//
// Usage:
//   node scripts/check-html-parity.mjs [--run]

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const repoRoot = resolve(import.meta.dirname, '..')
const registryPath = resolve(repoRoot, 'playground/src/registry.ts')
const contractPath = resolve(repoRoot, 'packages/core/test-support/html-parity.ts')
const exceptionsPath = resolve(import.meta.dirname, 'html-parity-exceptions.json')

export const ADAPTER_PARITY_TESTS = [
  { adapter: 'web', pkg: '@umstack/web', file: 'packages/web/src/__tests__/html-parity.test.ts' },
  { adapter: 'remix', pkg: '@umstack/remix', file: 'packages/remix/src/__tests__/html-parity.test.tsx' },
  { adapter: 'react', pkg: '@umstack/react', file: 'packages/react/tests/html-parity.test.tsx' },
  { adapter: 'vue', pkg: '@umstack/vue', file: 'packages/vue/tests/html-parity.test.ts' },
  { adapter: 'svelte', pkg: '@umstack/svelte', file: 'packages/svelte/tests/html-parity.test.ts' },
  { adapter: 'solid', pkg: '@umstack/solid', file: 'packages/solid/tests/html-parity.test.tsx' },
  { adapter: 'angular', pkg: '@umstack/angular', file: 'packages/angular/tests/html-parity.test.ts' },
]

export async function readRegistryEntries(file = registryPath) {
  const source = readFileSync(file, 'utf8')
  const mod = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`)
  return mod.registry
}

export function readCoveredSlugs(file = contractPath) {
  const source = readFileSync(file, 'utf8')
  return [...source.matchAll(/slug:\s*'([^']+)'/g)].map(match => match[1])
}

export function validateHtmlParityCoverage({ registrySlugs, coveredSlugs, exceptions, adapterTests }) {
  const errors = []
  const coveredSet = new Set(coveredSlugs)
  const registrySet = new Set(registrySlugs)

  for (const item of adapterTests) {
    if (!item.exists) {
      errors.push(`Missing HTML parity test harness for ${item.adapter}: ${item.file}`)
    } else if (!item.usesContract) {
      errors.push(`${item.file} must call htmlParityContract('${item.adapter}', ...)`)
    }
  }

  for (const slug of registrySlugs) {
    if (coveredSet.has(slug)) continue
    const reason = exceptions[slug]
    if (typeof reason !== 'string' || reason.trim().length < 8) {
      errors.push(`Registry entry "${slug}" is not covered by HTML parity tests and has no documented reason in scripts/html-parity-exceptions.json`)
    }
  }

  for (const [slug, reason] of Object.entries(exceptions)) {
    if (!registrySet.has(slug)) {
      errors.push(`Stale exception "${slug}" in scripts/html-parity-exceptions.json: not present in playground/src/registry.ts`)
    }
    if (coveredSet.has(slug)) {
      errors.push(`Stale exception "${slug}" in scripts/html-parity-exceptions.json: already covered by HTML_PARITY_CASES`)
    }
    if (typeof reason !== 'string' || reason.trim().length < 8) {
      errors.push(`Exception "${slug}" must provide a concrete reason`)
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    coveredCount: coveredSlugs.length,
    exceptionCount: Object.keys(exceptions).length,
    totalRegistry: registrySlugs.length,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const entries = await readRegistryEntries()
  const registrySlugs = entries.map(e => e.slug)
  const coveredSlugs = readCoveredSlugs()
  const exceptions = JSON.parse(readFileSync(exceptionsPath, 'utf8')).exceptions ?? {}
  const adapterTests = ADAPTER_PARITY_TESTS.map(item => {
    const abs = resolve(repoRoot, item.file)
    const exists = existsSync(abs)
    const usesContract = exists && readFileSync(abs, 'utf8').includes('htmlParityContract(')
    return { ...item, exists, usesContract }
  })

  const result = validateHtmlParityCoverage({ registrySlugs, coveredSlugs, exceptions, adapterTests })
  if (!result.ok) {
    console.error(`HTML parity coverage check failed (${result.errors.length}):`)
    for (const err of result.errors) console.error(`  - ${err}`)
    process.exit(1)
  }

  console.log(
    `HTML parity coverage OK: ${result.coveredCount} components tested across 7 adapters, ${result.exceptionCount} documented exceptions (${result.totalRegistry} registry entries).`,
  )

  if (process.argv.includes('--run')) {
    for (const item of ADAPTER_PARITY_TESTS) {
      const relTest = item.file.replace(/^packages\/[^/]+\//, '')
      console.log(`Running ${item.adapter} HTML parity suite...`)
      execFileSync('pnpm', ['--filter', item.pkg, 'test', '--maxWorkers=2', relTest], {
        cwd: repoRoot,
        stdio: 'inherit',
      })
    }
  }
}

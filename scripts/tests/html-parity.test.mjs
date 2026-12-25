import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import {
  ADAPTER_PARITY_TESTS,
  readCoveredSlugs,
  readRegistryEntries,
  validateHtmlParityCoverage,
} from '../check-html-parity.mjs'

const repoRoot = resolve(import.meta.dirname, '../..')

test('validateHtmlParityCoverage fails on uncovered registry entries, stale exceptions, and missing adapters', () => {
  const baseAdapters = ADAPTER_PARITY_TESTS.map(item => ({ ...item, exists: true, usesContract: true }))

  const missing = validateHtmlParityCoverage({
    registrySlugs: ['button', 'new-widget'],
    coveredSlugs: ['button'],
    exceptions: {},
    adapterTests: baseAdapters,
  })
  assert.equal(missing.ok, false)
  assert.match(missing.errors[0], /new-widget/)

  const stale = validateHtmlParityCoverage({
    registrySlugs: ['button'],
    coveredSlugs: ['button'],
    exceptions: { button: 'Already covered component' },
    adapterTests: baseAdapters,
  })
  assert.equal(stale.ok, false)
  assert.match(stale.errors[0], /Stale exception "button"/)

  const missingAdapter = validateHtmlParityCoverage({
    registrySlugs: ['button'],
    coveredSlugs: ['button'],
    exceptions: {},
    adapterTests: baseAdapters.map((item, idx) => (idx === 0 ? { ...item, exists: false } : item)),
  })
  assert.equal(missingAdapter.ok, false)
  assert.match(missingAdapter.errors[0], /Missing HTML parity test harness/)
})

test('every current registry entry is accounted for across all seven adapters', async () => {
  const entries = await readRegistryEntries()
  const coveredSlugs = readCoveredSlugs()
  const exceptions = JSON.parse(readFileSync(resolve(repoRoot, 'scripts/html-parity-exceptions.json'), 'utf8')).exceptions
  const adapterTests = ADAPTER_PARITY_TESTS.map(item => {
    const abs = resolve(repoRoot, item.file)
    const exists = existsSync(abs)
    return { ...item, exists, usesContract: exists && readFileSync(abs, 'utf8').includes('htmlParityContract(') }
  })

  const result = validateHtmlParityCoverage({
    registrySlugs: entries.map(e => e.slug),
    coveredSlugs,
    exceptions,
    adapterTests,
  })
  assert.deepEqual(result.errors, [])
  assert.equal(result.ok, true)
  assert.ok(result.coveredCount >= 20)
})

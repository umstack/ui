import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyMutant,
  discoverChangedCoreFiles,
  generateMutants,
  parseArgs,
  resolveCoreTestsForFile,
  summarizeResults,
} from '../mutate-core.mjs'

test('generateMutants creates valid AST mutations and skips type annotations and string concatenation', () => {
  const source = `
export interface Range { min: number; max: number }
export function clamp(value: number, min: number, max: number, active: boolean): number {
  const label = 'value: ' + String(value)
  if (!active && label.length > 0) return min
  if (value <= min) return min
  if (value >= max) return max
  return value + 1
}
`
  const mutants = generateMutants(source, 'clamp.ts')
  assert.ok(mutants.length >= 8, `expected at least 8 mutants, got ${mutants.length}`)

  // Never mutates string concatenation `'value: ' + String(value)`
  assert.equal(
    mutants.some(m => source.slice(m.start - 10, m.end + 10).includes("'value: '")),
    false,
    'string concatenation should not be mutated to subtraction',
  )

  // Includes logical, boundary, unary negation, and arithmetic mutants
  assert.ok(mutants.some(m => m.original === '&&' && m.replacement === '||'))
  assert.ok(mutants.some(m => m.original === '<=' && m.replacement === '<'))
  assert.ok(mutants.some(m => m.original === '!' && m.replacement === ''))
  assert.ok(mutants.some(m => m.original === '+' && m.replacement === '-'))

  // Applying each mutant produces a distinct modified source
  for (const mutant of mutants) {
    const mutated = applyMutant(source, mutant)
    assert.notEqual(mutated, source)
  }
})

test('resolveCoreTestsForFile maps core modules to their test suites including random-data tests', async () => {
  const progressTests = await resolveCoreTestsForFile('packages/core/src/progress.ts')
  assert.ok(progressTests.includes('src/__tests__/progress.test.ts'))

  const moneyTests = await resolveCoreTestsForFile('packages/core/src/money.ts')
  assert.ok(moneyTests.includes('src/__tests__/money.test.ts'))
  assert.ok(moneyTests.includes('src/__tests__/random-data.test.ts'))

  // No test is named after this file, but some import it.
  assert.ok((await resolveCoreTestsForFile('packages/core/src/date-field.ts')).length > 0)
})

test('a mutant that is not valid code is left out, because every test would fail on it', () => {
  const replacements = generateMutants('export const pick = (a?: number, b?: number) => a ?? b ?? 0', 'pick.ts').map(m => m.replacement)
  assert.deepEqual(replacements, [])
  assert.deepEqual(generateMutants('export const pick = (a?: number) => a ?? 0', 'pick.ts').map(m => m.replacement), ['||'])
})

test('an unknown base stops the run instead of finding no changes', () => {
  assert.throws(() => discoverChangedCoreFiles('no-such-ref'))
})

test('parseArgs clamps workers to at most 2 and parses --file and --changed flags', () => {
  const single = parseArgs(['--file', 'packages/core/src/progress.ts', '--workers', '8', '--threshold', '85'])
  assert.deepEqual(single.files, ['packages/core/src/progress.ts'])
  assert.equal(single.workers, 2)
  assert.equal(single.threshold, 85)

  const changed = parseArgs(['--changed', 'origin/main', '--workers', '1', '--json'])
  assert.equal(changed.changed, true)
  assert.equal(changed.baseRef, 'origin/main')
  assert.equal(changed.workers, 1)
  assert.equal(changed.json, true)
})

test('summarizeResults computes totals and percentage scores accurately', () => {
  const summary = summarizeResults([
    { total: 10, killed: 8, survived: 1, timedOut: 1 },
    { total: 10, killed: 7, survived: 3, timedOut: 0 },
  ])
  assert.deepEqual(summary, { total: 20, killed: 15, survived: 4, timedOut: 1, score: 80 })
})

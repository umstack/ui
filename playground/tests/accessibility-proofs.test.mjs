import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, test } from 'node:test'
import { checkKeyboard, checkStructure, collectProofs, newPageProblems } from './support/accessibility-proofs.mjs'
import { withPreview } from './support/live-previews.mjs'
import { buildAccessibilityEvidence } from '../../scripts/generate-a11y-evidence.mjs'

const { getComponentKeyboardSpec } = await import('../src/accessibility-keyboard.ts')

// Examples keep timers and observers of their own, which would hold the process open.
after(() => setImmediate(() => process.exit()))

test('every keyboard table and component page agrees with its live preview, and the published status says exactly that', async () => {
  const { proofs, problems } = await collectProofs()
  assert.deepEqual(problems, [])
  const published = JSON.parse(readFileSync(new URL('../src/accessibility-evidence.json', import.meta.url), 'utf8'))
  assert.deepEqual(published, buildAccessibilityEvidence(proofs), 'Run `pnpm a11y:evidence` and commit the result')
})

test('a wrong keyboard table is found in both directions and proves nothing', async () => {
  const spec = getComponentKeyboardSpec('tabs')
  const extra = { keys: ['PageDown'], action: 'x', actionUk: 'x' }
  const promised = await checkKeyboard('tabs', { ...spec, bindings: [...spec.bindings, extra] })
  assert.deepEqual(promised.proven, [])
  assert.match(promised.problems.join('\n'), /no proof covers: PageDown/)

  const missing = await checkKeyboard('tabs', { ...spec, bindings: spec.bindings.filter(binding => !binding.keys.includes('Home')) })
  assert.deepEqual(missing.proven, [])
  assert.match(missing.problems.join('\n'), /preview handles keys that are not in its table: Home, End/)
})

test('a page on the list of known problems fails the tests once it passes, and so does a new problem', () => {
  const english = 'demo (en): Screen has 2 visible <h1> headings; expected one.'
  const ukrainian = english.replace('(en)', '(uk)')
  const both = { languages: ['en', 'uk'] }
  assert.deepEqual(newPageProblems('demo', { passed: [], problems: [english, ukrainian] }, both), [])
  assert.match(newPageProblems('demo', { passed: ['uk'], problems: [english] }, both).join(), /demo \(uk\): passes the page check now/)
  assert.deepEqual(newPageProblems('demo', { passed: [], problems: [english, ukrainian] }, { languages: ['uk'] }), [english])
  assert.deepEqual(newPageProblems('demo', { passed: ['uk'], problems: [english] }, undefined), [english])
})

test('the page check reads the live preview, not only the page around it', async () => {
  const { passed, problems } = await checkStructure('pagination')
  assert.deepEqual({ passed, problems }, { passed: ['en', 'uk'], problems: [] })
  await withPreview('pagination', root => {
    assert.ok(root.querySelector('um-pagination [aria-current="page"]'), 'The real component is mounted')
  })
})

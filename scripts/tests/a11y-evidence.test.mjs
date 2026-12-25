import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildAccessibilityEvidence } from '../generate-a11y-evidence.mjs'

const repoRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)))

test('playground/src/accessibility-evidence.json matches the generated evidence', () => {
  const expected = buildAccessibilityEvidence(repoRoot)
  const actual = JSON.parse(readFileSync(join(repoRoot, 'playground/src/accessibility-evidence.json'), 'utf8'))
  assert.deepEqual(actual, expected)
})

test('docs/accessibility/manual-results.json has the expected schema with no fabricated entries', () => {
  const manual = JSON.parse(readFileSync(join(repoRoot, 'docs/accessibility/manual-results.json'), 'utf8'))
  assert.equal(manual.schemaVersion, 1)
  for (const [group, platforms] of [
    ['voiceControl', ['windows', 'mac']],
    ['oneSwitchPhone', ['ios', 'android']],
  ]) {
    assert.ok(manual[group], `Missing ${group}`)
    for (const platform of platforms) {
      const bucket = manual[group][platform]
      assert.ok(Array.isArray(bucket.runs), `${group}.${platform}.runs must be an array`)
      assert.equal(typeof bucket.components, 'object')
      for (const [slug, record] of Object.entries(bucket.components)) {
        assert.ok(record.status === 'passed' || record.status === 'issue', `${slug} must have status passed or issue`)
        assert.ok(typeof record.date === 'string' && record.date.length >= 10, `${slug} must record a real date`)
        assert.ok(typeof record.tester === 'string' && record.tester.trim().length > 0, `${slug} must name the human tester`)
      }
    }
  }
})

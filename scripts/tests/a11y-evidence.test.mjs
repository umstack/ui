import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildAccessibilityEvidence, readBrowserReport } from '../generate-a11y-evidence.mjs'

const repoRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)))

// playground/tests/accessibility-proofs.test.mjs compares the published file with fresh proofs; that needs built packages.

test('evidence joins only the proofs it is given with recorded results', () => {
  const { components } = buildAccessibilityEvidence({
    kanban: { keyboard: ['Enter'], structure: ['en', 'uk'] },
    badge: { keyboard: [], structure: [] },
  })
  assert.deepEqual(Object.keys(components), ['kanban', 'badge'])
  assert.match(components.kanban.drag.test, /drag-alternatives\.test\.ts: Kanban exposes/)
  assert.equal(components.kanban.reflowException, true)
  assert.deepEqual(components.badge, { keyboard: [], structure: [], drag: null, reflowException: false })
})

test('a Playwright report proves only components whose test passed in every project', () => {
  const spec = (title, ...statuses) => ({
    title, tests: statuses.map(status => ({ status, expectedStatus: status === 'skipped' ? 'skipped' : 'passed' })),
  })
  const report = {
    stats: { startTime: '2026-12-26T09:00:00.000Z' },
    suites: [
      { file: 'accessibility-targets.spec.ts', specs: [
        spec('Button (#button) interactive targets', 'expected', 'expected'),
        spec('Chip (#chip) interactive targets', 'expected', 'unexpected'),
        spec('Tag (#tag) interactive targets', 'skipped'),
        spec('Card (#card) interactive targets', 'flaky'),
      ] },
      { file: 'button.spec.ts', specs: [spec('Button (#button) works', 'expected')] },
    ],
  }
  assert.deepEqual(readBrowserReport(report), { targetSize: { date: '2026-12-26', components: ['button'] } })
  assert.throws(() => readBrowserReport({ suites: [] }), /no start time/)
})

test('each browser check still has a spec that names the component in its test titles', () => {
  for (const file of ['accessibility-targets', 'accessibility-reflow', 'accessibility-text-spacing']) {
    assert.match(readFileSync(join(repoRoot, `e2e/${file}.spec.ts`), 'utf8'), /test\(`\$\{name\} \(#\$\{slug\}\)/, file)
  }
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

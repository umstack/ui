import assert from 'node:assert/strict'
import test from 'node:test'
import {
  formatBenchmarkMarkdown,
  gradeDuration,
  percentile,
  summarizeBenchmarkReport,
} from '../bench/list-response-phone.mjs'

test('percentile and gradeDuration follow Core Web Vitals interaction budgets', () => {
  assert.equal(percentile([], 95), null)
  assert.equal(percentile([10, 20, 30, 40, 100], 50), 30)
  assert.equal(percentile([10, 20, 30, 40, 100], 95), 100)

  assert.equal(gradeDuration(null, 200, 500), 'unmeasured')
  assert.equal(gradeDuration(180, 200, 500), 'good')
  assert.equal(gradeDuration(320, 200, 500), 'needs-improvement')
  assert.equal(gradeDuration(610, 200, 500), 'poor')
})

test('summarizeBenchmarkReport validates real reports and rejects empty ones', () => {
  assert.throws(() => summarizeBenchmarkReport({ runs: [] }), /no measured runs/i)
  assert.throws(() => summarizeBenchmarkReport(null), /JSON object/i)

  const summary = summarizeBenchmarkReport({
    measuredAt: '2026-12-25T18:00:00Z',
    device: { mobile: true, userAgent: 'Android Chrome', hardwareConcurrency: 4, deviceMemoryGb: 2 },
    runs: [
      { component: 'Table', itemCount: 1000, mountMs: 210, filterMs: 95, selectMs: 40 },
      { component: 'Table', itemCount: 1000, mountMs: 240, filterMs: 120, selectMs: 55 },
      { component: 'Listbox', itemCount: 1000, mountMs: 140, filterMs: null, selectMs: 260 },
    ],
  })

  assert.equal(summary.scenarios.length, 2)
  assert.equal(summary.scenarios[0].mountP95, 240)
  assert.equal(summary.scenarios[0].interactionGrade, 'good')
  assert.equal(summary.scenarios[1].interactionGrade, 'needs-improvement')

  const md = formatBenchmarkMarkdown(summary)
  assert.match(md, /mobile browser/)
  assert.match(formatBenchmarkMarkdown({ ...summary, device: { userAgent: 'Mac' } }), /desktop browser/)
  assert.match(md, /\| Table \| 1000 \| 2 \| 210 ms \| 240 ms \| 120 ms \| 55 ms \| good \|/)
  assert.match(md, /\| Listbox \| 1000 \| 1 \| 140 ms \| 140 ms \| — \| 260 ms \| needs-improvement \|/)
})

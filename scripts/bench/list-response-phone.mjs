// Item 737: Measure and summarize large-list responsiveness on a real slow phone
// (or via remote CDP to an Android phone over ADB). Never fabricates measurements.
//
// Usage:
//   node scripts/bench/list-response-phone.mjs --summarize <exported-report.json>
//   node scripts/bench/list-response-phone.mjs --cdp http://127.0.0.1:9222 [--url http://127.0.0.1:3000/#list-benchmark] [--out report.json]

import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export const PHONE_BUDGETS = {
  /** Good INP / interaction-to-next-paint threshold (Core Web Vitals). */
  interactionGoodMs: 200,
  /** Poor INP threshold (Core Web Vitals). */
  interactionPoorMs: 500,
  /** Target mount + first paint budget for large lists on low-end mobile. */
  mountGoodMs: 350,
}

export function percentile(values, p) {
  if (!Array.isArray(values) || values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return Math.round(sorted[idx] * 10) / 10
}

export function gradeDuration(ms, goodMs, poorMs = goodMs * 2.5) {
  if (ms === null || !Number.isFinite(ms)) return 'unmeasured'
  if (ms <= goodMs) return 'good'
  if (ms <= poorMs) return 'needs-improvement'
  return 'poor'
}

/** Validate and summarize a JSON report exported from `#list-benchmark` on a phone or CDP run. */
export function summarizeBenchmarkReport(report) {
  if (!report || typeof report !== 'object') {
    throw new Error('Benchmark report must be a JSON object.')
  }
  if (!Array.isArray(report.runs) || report.runs.length === 0) {
    throw new Error('Benchmark report contains no measured runs. Measure on a real device first.')
  }

  const source = report.source === 'real-device' ? 'real-device' : 'emulated'
  const byScenario = new Map()
  for (const run of report.runs) {
    if (!run || typeof run.component !== 'string' || typeof run.itemCount !== 'number') {
      throw new Error('Each run must include component (string) and itemCount (number).')
    }
    const key = `${run.component}@${run.itemCount}`
    let bucket = byScenario.get(key)
    if (!bucket) {
      bucket = { component: run.component, itemCount: run.itemCount, mountMs: [], filterMs: [], selectMs: [] }
      byScenario.set(key, bucket)
    }
    if (typeof run.mountMs === 'number' && Number.isFinite(run.mountMs)) bucket.mountMs.push(run.mountMs)
    if (typeof run.filterMs === 'number' && Number.isFinite(run.filterMs)) bucket.filterMs.push(run.filterMs)
    if (typeof run.selectMs === 'number' && Number.isFinite(run.selectMs)) bucket.selectMs.push(run.selectMs)
  }

  const scenarios = [...byScenario.values()].map(bucket => {
    const mountP50 = percentile(bucket.mountMs, 50)
    const mountP95 = percentile(bucket.mountMs, 95)
    const filterP95 = percentile(bucket.filterMs, 95)
    const selectP95 = percentile(bucket.selectMs, 95)
    const worstInteraction = Math.max(filterP95 ?? 0, selectP95 ?? 0) || null
    return {
      component: bucket.component,
      itemCount: bucket.itemCount,
      samples: bucket.mountMs.length,
      mountP50,
      mountP95,
      filterP95,
      selectP95,
      mountGrade: gradeDuration(mountP95, PHONE_BUDGETS.mountGoodMs),
      interactionGrade: gradeDuration(worstInteraction, PHONE_BUDGETS.interactionGoodMs, PHONE_BUDGETS.interactionPoorMs),
    }
  })

  return {
    source,
    measuredAt: typeof report.measuredAt === 'string' ? report.measuredAt : null,
    device: report.device ?? {},
    scenarios,
  }
}

export function formatBenchmarkMarkdown(summary) {
  const fmt = v => (v === null ? '—' : `${v} ms`)
  const lines = [
    `## Large-list responsiveness (${summary.source === 'real-device' ? 'real phone' : 'emulated'})`,
    '',
    `- Measured at: ${summary.measuredAt ?? 'unspecified'}`,
    `- Device: ${summary.device?.userAgent ?? 'unspecified'} (cores: ${summary.device?.hardwareConcurrency ?? '?'}, memory: ${summary.device?.deviceMemoryGb ?? '?'} GB)`,
    '',
    '| Component | Items | Samples | Mount p50 | Mount p95 | Filter p95 | Select p95 | Interaction grade |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
  ]
  for (const row of summary.scenarios) {
    lines.push(
      `| ${row.component} | ${row.itemCount} | ${row.samples} | ${fmt(row.mountP50)} | ${fmt(row.mountP95)} | ${fmt(row.filterP95)} | ${fmt(row.selectP95)} | ${row.interactionGrade} |`,
    )
  }
  return `${lines.join('\n')}\n`
}

async function runCdpCollection(cdpUrl, pageUrl, outFile) {
  const { chromium } = await import('@playwright/test')
  const browser = await chromium.connectOverCDP(cdpUrl)
  try {
    const context = browser.contexts()[0] ?? await browser.newContext()
    const page = await context.newPage()
    await page.goto(pageUrl, { waitUntil: 'networkidle' })
    await page.locator('[data-benchmark-run-all]').click()
    await page.locator('[data-benchmark-status="done"]').waitFor({ timeout: 120_000 })
    const raw = await page.locator('[data-benchmark-json]').textContent()
    const report = JSON.parse(raw ?? '{}')
    report.source = 'real-device'
    if (outFile) await writeFile(outFile, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
    const summary = summarizeBenchmarkReport(report)
    process.stdout.write(formatBenchmarkMarkdown(summary))
  } finally {
    await browser.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const flag = name => {
    const idx = args.indexOf(name)
    return idx >= 0 ? args[idx + 1] : undefined
  }
  const summarizePath = flag('--summarize')
  const cdpUrl = flag('--cdp')

  if (summarizePath) {
    const report = JSON.parse(await readFile(summarizePath, 'utf8'))
    const summary = summarizeBenchmarkReport(report)
    process.stdout.write(formatBenchmarkMarkdown(summary))
  } else if (cdpUrl) {
    const pageUrl = flag('--url') ?? 'http://127.0.0.1:3000/#list-benchmark'
    const outFile = flag('--out')
    await runCdpCollection(cdpUrl, pageUrl, outFile)
  } else {
    console.error('Usage:')
    console.error('  node scripts/bench/list-response-phone.mjs --summarize <report.json>')
    console.error('  node scripts/bench/list-response-phone.mjs --cdp http://127.0.0.1:9222 [--url http://127.0.0.1:3000/#list-benchmark] [--out report.json]')
    process.exit(1)
  }
}

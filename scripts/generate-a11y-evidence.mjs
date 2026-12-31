#!/usr/bin/env node
/**
 * Writes playground/src/accessibility-evidence.json, the only source of the accessibility status on component pages.
 * A result gets there only from a check that ran: the live preview proofs run here, drag alternatives name an active
 * core test, browser results come from a Playwright report, and manual results from people.
 *
 * Usage, after `pnpm build`:
 *   node scripts/generate-a11y-evidence.mjs                        # run the proofs and write the file
 *   node scripts/generate-a11y-evidence.mjs --check                # run the proofs and compare
 *   node scripts/generate-a11y-evidence.mjs --browser-report <json># also record a Playwright JSON report
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scanDragAlternatives } from './check-drag-alternatives.mjs'

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const outputPath = join(repoRoot, 'playground/src/accessibility-evidence.json')
const browserResultsPath = join(repoRoot, 'docs/accessibility/browser-results.json')

/** The specs with one test for each component page, and the status row each one proves. */
const browserChecks = {
  'accessibility-targets.spec.ts': 'targetSize',
  'accessibility-reflow.spec.ts': 'reflow',
  'accessibility-text-spacing.spec.ts': 'textSpacing',
}

const readJson = path => JSON.parse(readFileSync(path, 'utf8'))

/** Reads the components that passed from a Playwright JSON report. A failed or skipped test proves nothing. */
export function readBrowserReport(report) {
  const date = String(report.stats?.startTime ?? '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('The Playwright report has no start time.')
  const results = {}
  const read = suite => {
    for (const child of suite.suites ?? []) read(child)
    for (const spec of suite.specs ?? []) {
      const check = browserChecks[basename(spec.file ?? suite.file ?? '')]
      const slug = /\(#([a-z0-9-]+)\)/.exec(spec.title)?.[1]
      if (!check || !slug) continue
      results[check] ??= { date, components: [] }
      const passed = spec.tests.length > 0 && spec.tests.every(test => test.status === 'expected' && test.expectedStatus === 'passed')
      if (passed) results[check].components.push(slug)
    }
  }
  for (const suite of report.suites ?? []) read(suite)
  for (const result of Object.values(results)) result.components = [...new Set(result.components)].sort()
  return results
}

/** Joins the proofs of this run (`{ [slug]: { keyboard, structure } }`) with the recorded results. */
export function buildAccessibilityEvidence(proofs, root = repoRoot) {
  const exceptions = readJson(join(root, 'docs/accessibility/exceptions.json'))
  const manual = readJson(join(root, 'docs/accessibility/manual-results.json'))
  const drag = new Map(scanDragAlternatives(root).covered
    .filter(item => item.status === 'verified')
    .map(({ component, alternative, alternativeUk, test }) => [component, { alternative, alternativeUk, test }]))
  const reflow = new Set(exceptions.reflow.map(entry => entry.target))
  return {
    generatedBy: 'scripts/generate-a11y-evidence.mjs',
    browserResults: readJson(join(root, 'docs/accessibility/browser-results.json')).results,
    manualResults: { voiceControl: manual.voiceControl, oneSwitchPhone: manual.oneSwitchPhone },
    components: Object.fromEntries(Object.entries(proofs).map(([slug, proof]) => [slug, {
      keyboard: proof.keyboard,
      structure: proof.structure,
      drag: drag.get(slug) ?? null,
      reflowException: reflow.has(slug),
    }])),
  }
}

export const formatEvidence = evidence => `${JSON.stringify(evidence, null, 2)}\n`

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const reportIndex = process.argv.indexOf('--browser-report')
  if (reportIndex > 0) {
    const stored = readJson(browserResultsPath)
    stored.results = { ...stored.results, ...readBrowserReport(readJson(resolve(process.argv[reportIndex + 1]))) }
    writeFileSync(browserResultsPath, formatEvidence(stored))
  }
  const { collectProofs } = await import('../playground/tests/support/accessibility-proofs.mjs')
  const { proofs, problems } = await collectProofs()
  for (const problem of problems) console.error(problem)
  const next = formatEvidence(buildAccessibilityEvidence(proofs))
  if (!process.argv.includes('--check')) {
    writeFileSync(outputPath, next)
    console.log(`Wrote ${outputPath}`)
  } else if (!existsSync(outputPath) || readFileSync(outputPath, 'utf8') !== next) {
    console.error('playground/src/accessibility-evidence.json is out of date. Run `pnpm a11y:evidence`.')
    process.exit(1)
  } else {
    console.log('playground/src/accessibility-evidence.json is up to date.')
  }
  process.exit(problems.length ? 1 : 0)
}

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const checksSource = readFileSync(resolve(repoRoot, 'e2e/accessibility-checks.ts'), 'utf8')
const checks = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(checksSource))}`)

test('the CI screenshot suite does not run the accessibility scenes, which have a config and pictures of their own', () => {
  const testMatch = file => /testMatch: '([^']+)'/.exec(readFileSync(resolve(repoRoot, file), 'utf8'))[1]
  assert.equal(testMatch('playwright.visual.config.ts'), 'components.visual.ts')
  assert.equal(testMatch('playwright.visual-a11y.config.ts'), 'accessibility.visual.ts')
})

test('evaluateTargetBoxes passes targets >= 24px, inline prose links, and well-spaced small targets', () => {
  const violations = checks.evaluateTargetBoxes([
    { id: 'b1', tag: 'button', label: 'Save', x: 0, y: 0, width: 44, height: 36 },
    { id: 'b2', tag: 'button', label: 'Exact min', x: 50, y: 0, width: 24, height: 24 },
    { id: 'link', tag: 'a', label: 'inline docs', x: 52, y: 2, width: 16, height: 14, inlineInProse: true },
    // 18x18 target centered at (200, 100), far away from any neighbor (> 24px spacing circle).
    { id: 'spaced', tag: 'button', label: 'Spaced small', x: 191, y: 91, width: 18, height: 18 },
  ])
  assert.deepEqual(violations, [])
})

test('evaluateTargetBoxes flags crowded undersized targets (< 24px) and degenerate zero-size targets', () => {
  const violations = checks.evaluateTargetBoxes([
    { id: 'a', tag: 'button', label: 'Tag 1 remove', x: 10, y: 10, width: 16, height: 16 },
    { id: 'b', tag: 'button', label: 'Tag 2 remove', x: 28, y: 10, width: 16, height: 16 },
    { id: 'c', tag: 'button', label: 'Zero', x: 100, y: 100, width: 0, height: 24 },
  ])
  assert.equal(violations.length, 3)
  assert.match(violations[0].reason, /within 24px spacing/)
  assert.match(violations[2].reason, /degenerate dimensions/)
})

test('evaluateReflowMetrics catches 320px horizontal overflow and excessive topbar height, and honors 2D exceptions', () => {
  assert.deepEqual(
    checks.evaluateReflowMetrics({
      viewportWidth: 320,
      viewportHeight: 256,
      documentScrollWidth: 320,
      previewScrollWidth: 320,
      previewClientWidth: 320,
      previewHeight: 180,
      topbarHeight: 60,
    }),
    [],
  )

  const issues = checks.evaluateReflowMetrics({
    viewportWidth: 320,
    viewportHeight: 256,
    documentScrollWidth: 420,
    previewScrollWidth: 380,
    previewClientWidth: 280,
    previewHeight: 0,
    topbarHeight: 170,
  })
  assert.equal(issues.length, 4)

  // A 2D content exception (such as a wide data table) allows preview horizontal scroll,
  // while still forbidding document-level horizontal overflow.
  assert.deepEqual(
    checks.evaluateReflowMetrics({
      viewportWidth: 320,
      viewportHeight: 256,
      documentScrollWidth: 320,
      previewScrollWidth: 640,
      previewClientWidth: 280,
      previewHeight: 180,
      topbarHeight: 60,
      has2dException: true,
    }),
    [],
  )
})

test('TEXT_SPACING_CSS applies all four WCAG 1.4.12 spacing overrides and exceptions file loads cleanly', () => {
  assert.match(checks.TEXT_SPACING_CSS, /line-height:\s*1\.5\s*!important/)
  assert.match(checks.TEXT_SPACING_CSS, /letter-spacing:\s*0\.12em\s*!important/)
  assert.match(checks.TEXT_SPACING_CSS, /word-spacing:\s*0\.16em\s*!important/)
  assert.match(checks.TEXT_SPACING_CSS, /margin-bottom:\s*2em\s*!important/)

  const exceptions = checks.loadAccessibilityExceptions(repoRoot)
  assert.ok(Array.isArray(exceptions.targetSize))
  assert.ok(Array.isArray(exceptions.reflow))
  assert.ok(Array.isArray(exceptions.dragAlternatives))
})

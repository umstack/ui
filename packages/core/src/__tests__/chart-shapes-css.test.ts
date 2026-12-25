// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('defines forced-colors without --um-* tokens, >=24px targets, and zero animations', () => {
  const css = readFileSync(new URL('../css/chart-shapes.css', import.meta.url), 'utf8')
  const forced = css.slice(css.indexOf('@media (forced-colors: active)'))
  expect(forced).toContain('CanvasText')
  expect(forced).toContain('Highlight')
  expect(forced).not.toMatch(/--um-/)
  expect(css).not.toMatch(/animation|transition/)
  expect(css).toContain('min-inline-size: 2rem')
  expect(css).toContain('min-block-size: 2rem')
})

it('keeps page scrolling by touch, shows a failed export, and fades a button without disabling it', () => {
  const css = readFileSync(new URL('../css/chart-shapes.css', import.meta.url), 'utf8')
  const base = readFileSync(new URL('../css/chart.css', import.meta.url), 'utf8')
  expect(css).not.toContain('touch-action')
  expect(base).toMatch(/\.chart-plot \{[^}]*touch-action: pan-y/)
  expect(css).toMatch(/&\[data-failed\] \{ color: var\(--um-danger\)/)
  expect(css).toContain('&[aria-disabled="true"]')
  expect(css).not.toMatch(/:disabled/)
})

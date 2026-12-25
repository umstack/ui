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

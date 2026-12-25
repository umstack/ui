// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  createEmptyStateIllustrationElement,
  emptyStateIllustrationNames,
  getEmptyStateIllustration,
  isEmptyStateIllustration,
  renderEmptyStateIllustrationSvg,
} from '../empty-state-illustrations.js'

const themeCss = readFileSync(resolve(__dirname, '../css/theme.css'), 'utf8')

describe('theme-colored empty state illustrations (item 681)', () => {
  it('defines all illustrations using only --um-* theme tokens and forced-colors tone markers', () => {
    expect(emptyStateIllustrationNames.length).toBeGreaterThanOrEqual(8)
    for (const name of emptyStateIllustrationNames) {
      expect(isEmptyStateIllustration(name)).toBe(true)
      const item = getEmptyStateIllustration(name)!
      expect(item.viewBox).toBe('0 0 120 96')
      expect(item.shapes.length).toBeGreaterThanOrEqual(3)

      const svgString = renderEmptyStateIllustrationSvg(name)
      expect(svgString).toContain('aria-hidden="true"')
      expect(svgString).not.toMatch(/#[0-9a-f]{3,6}/i)
      expect(svgString).not.toMatch(/rgb\(|hsl\(/i)

      for (const shape of item.shapes) {
        expect(shape.attrs['data-tone'], `${name} shape missing data-tone`).toBeDefined()
        for (const attr of ['fill', 'stroke']) {
          const val = shape.attrs[attr]
          if (!val || val === 'none') continue
          const token = /^var\((--um-[\w-]+)\)$/.exec(val)?.[1]
          expect(token, `${name} ${attr} must use --um-* token, got ${val}`).toBeDefined()
          expect(themeCss, `${token} must exist in theme.css`).toContain(`${token}:`)
        }
      }
    }
  })

  it('builds real namespaced SVG elements without innerHTML and rejects unknown names', () => {
    const svg = createEmptyStateIllustrationElement(document, 'no-results')
    expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg')
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.children.length).toBe(getEmptyStateIllustration('no-results')!.shapes.length)

    expect(isEmptyStateIllustration('unknown')).toBe(false)
    expect(getEmptyStateIllustration('unknown')).toBeUndefined()
  })
})

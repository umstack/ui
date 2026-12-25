// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { applyDensity, densities, densityScales, isDensity, readDensity } from '../density.js'

const readCss = (name: string) => readFileSync(resolve(__dirname, '../css', name), 'utf8')

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-density')
})

describe('density system (item 674)', () => {
  it('keeps default density multipliers at 1 in theme.css and scopes overrides in density.css', () => {
    const theme = readCss('theme.css')
    const [light, dark] = theme.split(':where([data-theme="dark"], .dark)')
    for (const block of [light!, dark!]) {
      expect(block).toContain('--um-density-scale: 1;')
      expect(block).toContain('--um-density-space-x: 1;')
      expect(block).toContain('--um-density-space-y: 1;')
      expect(block).toContain('--um-density-control-scale: 1;')
    }

    const densityCss = readCss('density.css')
    expect(densityCss).toContain('[data-density="compact"]')
    expect(densityCss).toContain('[data-density="comfortable"]')
    expect(densityCss).toContain('[data-density="default"]')
    // Compact scales below 1, comfortable scales above 1
    expect(densityScales.compact.scale).toBeLessThan(1)
    expect(densityScales.default.scale).toBe(1)
    expect(densityScales.comfortable.scale).toBeGreaterThan(1)
    // Enforces 24px (1.5rem) interactive minimum and coarse pointer touch targets
    expect(densityCss).toContain('max(1.5rem,')
    expect(densityCss).toContain('@media (pointer: coarse)')
    expect(readCss('index.css')).toContain("@import './density.css';")
  })

  it('applies and reads density from any parent container, including nested overrides', () => {
    const outer = document.createElement('section')
    const inner = document.createElement('div')
    const button = document.createElement('button')
    inner.append(button)
    outer.append(inner)
    document.body.append(outer)

    expect(readDensity(button)).toBe('default')

    expect(applyDensity(outer, 'compact')).toBe(true)
    expect(outer.getAttribute('data-density')).toBe('compact')
    expect(readDensity(button)).toBe('compact')

    // Nested default explicitly resets inside a compact ancestor
    expect(applyDensity(inner, 'default', { explicitDefault: true })).toBe(true)
    expect(inner.getAttribute('data-density')).toBe('default')
    expect(readDensity(button)).toBe('default')

    // Nested comfortable overrides outer compact
    expect(applyDensity(inner, 'comfortable')).toBe(true)
    expect(readDensity(button)).toBe('comfortable')

    // Removing default attribute restores inheritance from outer
    expect(applyDensity(inner, 'default')).toBe(true)
    expect(inner.hasAttribute('data-density')).toBe(false)
    expect(readDensity(button)).toBe('compact')
  })

  it('validates density values and rejects invalid inputs cleanly', () => {
    for (const d of densities) expect(isDensity(d)).toBe(true)
    expect(isDensity('cozy')).toBe(false)
    expect(isDensity('')).toBe(false)
    expect(isDensity(null)).toBe(false)
    expect(applyDensity(null, 'compact')).toBe(false)
    expect(applyDensity(document.body, 'invalid' as never)).toBe(false)
    expect(readDensity(null)).toBe('default')
  })
})

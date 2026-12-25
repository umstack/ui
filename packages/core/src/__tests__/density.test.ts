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

describe('density', () => {
  it('sets the documented multipliers for each density and leaves them out of the themes', () => {
    const css = readCss('density.css')
    const block = (selector: string) => css.slice(css.indexOf(`  ${selector} {`)).split('}')[0]!
    for (const [selector, density] of [
      ['[data-density]', 'default'],
      ['[data-density="compact"]', 'compact'],
      ['[data-density="comfortable"]', 'comfortable'],
    ] as const) {
      const { scale, spaceX, spaceY, controlScale } = densityScales[density]
      expect(block(selector)).toContain(`--um-density-scale: ${scale};`)
      expect(block(selector)).toContain(`--um-density-space-x: ${spaceX};`)
      expect(block(selector)).toContain(`--um-density-space-y: ${spaceY};`)
      expect(block(selector)).toContain(`--um-density-control-scale: ${controlScale};`)
    }
    // Declared by a theme, they would bring the normal size back inside a compact container.
    const theme = readCss('theme.css')
    const root = theme.slice(theme.indexOf(':where(:root) {')).split('}')[0]!
    expect(root.match(/--um-(?:density-[\w-]+|text-scale): 1;/g)).toHaveLength(5)
    expect(theme.replace(root, '')).not.toMatch(/--um-(?:density-|text-scale)/)
    expect(readCss('index.css')).toContain("@import './density.css';")
  })

  it('reaches every form field, list and panel through its real class name', () => {
    const css = readCss('density.css')
    for (const name of [
      'input-field-wrapper', 'textarea-field-wrapper', 'select-field-wrapper', 'autocomplete-input-wrapper',
      'number-input-field-wrapper', 'date-picker-field-wrapper', 'phone-field-control', 'color-picker-field',
      'tree-select-trigger', 'checkbox-group', 'radio-group', 'btn', 'chip', 'tab', 'pagination-item',
      'table-cell', 'card-body', 'modal-body', 'drawer-body', 'tree-view-item', 'menu-item',
      'listbox-item', 'key-value-item', 'accordion-trigger', 'toast',
    ]) {
      expect(css, name).toMatch(new RegExp(`&\\.${name}(?![\\w-])[^}]*var\\(--um-density-`))
    }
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

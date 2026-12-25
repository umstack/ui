// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseThemeCssTokens, previewFigmaTokenImport } from '../figma-import.js'

const themeCss = readFileSync(new URL('../css/theme.css', import.meta.url), 'utf8')
const figmaLight = JSON.parse(readFileSync(new URL('../../../../docs/figma/light.tokens.json', import.meta.url), 'utf8'))
const figmaDark = JSON.parse(readFileSync(new URL('../../../../docs/figma/dark.tokens.json', import.meta.url), 'utf8'))

describe('Figma token import with diff preview and validation', () => {
  it('treats unchanged exported Figma files as zero diffs with zero errors', () => {
    const preview = previewFigmaTokenImport(themeCss, { light: figmaLight, dark: figmaDark })
    expect(preview.valid).toBe(true)
    expect(preview.errors).toEqual([])
    expect(preview.warnings).toEqual([])
    expect(preview.changes).toEqual([])
    expect(preview.unchangedCount).toBeGreaterThan(200)
    expect(preview.cssOverrides).toBe('')
    expect(preview.updatedThemeCss).toBe(themeCss)
  })

  it('produces an accurate diff preview and updated CSS when tokens change in Figma', () => {
    const modifiedLight = structuredClone(figmaLight)
    modifiedLight.color.primary.$value = { colorSpace: 'srgb', components: [0.0588, 0.4627, 0.4314], alpha: 1, hex: '#0F766E' }
    modifiedLight.dimension['radius-medium'].$value = { value: 16, unit: 'px' }
    modifiedLight.duration['transition-duration'].$value = { value: 0.18, unit: 's' }
    modifiedLight.number['opacity-hover'].$value = 75

    const modifiedDark = structuredClone(figmaDark)
    modifiedDark.color['danger-solid'].$value = '{color.danger-400}'

    const preview = previewFigmaTokenImport(themeCss, { light: modifiedLight, dark: modifiedDark })
    expect(preview.valid).toBe(true)
    expect(preview.errors).toEqual([])
    expect(preview.changes.map(c => `${c.scheme}:${c.token}`)).toEqual([
      'light:primary',
      'light:radius-medium',
      'light:opacity-hover',
      'light:transition-duration',
      'dark:danger-solid',
    ])
    expect(preview.lightOverrides['radius-medium']).toBe('16px')
    expect(preview.lightOverrides['transition-duration']).toBe('180ms')
    expect(preview.lightOverrides['opacity-hover']).toBe('.75')
    expect(preview.darkOverrides['danger-solid']).toBe('var(--um-danger-400)')

    // Updated theme.css parses back with the new values in the right modes
    const reparsed = parseThemeCssTokens(preview.updatedThemeCss)
    expect(reparsed.light.get('radius-medium')).toBe('16px')
    expect(reparsed.dark.get('radius-medium')).toBe('12px')
    expect(reparsed.dark.get('danger-solid')).toBe('var(--um-danger-400)')
    expect(reparsed.light.get('danger-solid')).toBe('var(--um-danger-600)')
  })

  it('rejects invalid token types, out-of-range values, broken aliases, and unknown tokens safely', () => {
    const badLight = {
      color: {
        primary: { $type: 'color', $value: { components: [2, -1, 0], alpha: 1 } },
        'danger-solid': { $type: 'color', $value: '{color.does-not-exist}' },
        'brand-custom-extra': { $type: 'color', $value: '#123456' },
      },
      dimension: {
        'radius-small': { $type: 'dimension', $value: { value: -5, unit: 'px' } },
      },
      number: {
        'opacity-hover': { $type: 'number', $value: 150 },
      },
    }

    const preview = previewFigmaTokenImport(themeCss, { light: badLight })
    expect(preview.valid).toBe(false)
    expect(preview.errors.length).toBe(4)
    expect(preview.warnings).toHaveLength(1)
    expect(preview.warnings[0]!.token).toBe('brand-custom-extra')
    // Must not rewrite theme.css when validation fails
    expect(preview.updatedThemeCss).toBe(themeCss)
  })

  it('does not replace a value with another kind of value', () => {
    const preview = previewFigmaTokenImport(themeCss, {
      light: {
        dimension: { primary: { $type: 'dimension', $value: { value: 5, unit: 'px' } } },
        color: { 'radius-medium': { $type: 'color', $value: '#ffffff' }, 'shadow-small': { $type: 'color', $value: '#ffffff' } },
        number: { focus: { $type: 'number', $value: 3 } },
      },
    })
    expect(preview.errors.map(({ token }) => token)).toEqual(['primary', 'radius-medium', 'shadow-small', 'focus'])
    expect(preview.changes).toEqual([])
    expect(preview.updatedThemeCss).toBe(themeCss)
  })

  it('does not link to a variable that exists only in Figma', () => {
    const preview = previewFigmaTokenImport(themeCss, {
      light: { color: { primary: { $type: 'color', $value: '{color.brand}' }, brand: { $type: 'color', $value: '#123456' } } },
    })
    expect(preview.errors).toEqual([expect.objectContaining({ token: 'primary', message: 'Links to "brand", which does not exist in theme.css.' })])
    expect(preview.cssOverrides).toBe('')
  })

  it('gives plain Figma numbers the unit they have in the theme', () => {
    const number = ($value: number) => ({ $type: 'number', $value })
    const preview = previewFigmaTokenImport(themeCss, {
      light: { number: { 'transition-duration': number(0.18), 'radius-medium': number(16), 'font-size-small': number(15), 'radius-small': number(8) } },
    })
    expect(preview.errors).toEqual([])
    expect(preview.lightOverrides).toEqual({ 'transition-duration': '180ms', 'radius-medium': '16px', 'font-size-small': '0.9375rem' })
  })
})

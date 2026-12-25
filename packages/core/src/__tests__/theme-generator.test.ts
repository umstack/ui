// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { formatColor, parseColor } from '../color.js'
import {
  auditedContrastPairs,
  auditThemeContrast,
  formatGeneratedThemeCss,
  generateThemeFromBrand,
  type BrandHarmony,
} from '../theme-generator.js'

describe('brand theme generator and contrast audit', () => {
  it('generates full light and dark themes passing WCAG AA (4.5:1) across extreme brand colors', () => {
    const brands = [
      '#006fee', // blue
      '#ffff00', // extreme yellow
      '#00ffff', // neon cyan
      '#ff0080', // hot pink
      '#10b981', // emerald
      '#ffffff', // pure white
      '#000000', // pure black
      '#0a1033', // very dark navy
      '#808080', // mid neutral gray
      'hsl(28 95% 52%)', // orange hsl
      'rebeccapurple', // named CSS color
      '#fffef5', // near white
      '#050505', // near black
      '#ff0000', // strong red
    ]

    for (const brand of brands) {
      const theme = generateThemeFromBrand(brand)
      expect(theme.audit.passes, `brand ${brand} failures: ${JSON.stringify(theme.audit.failures)}`).toBe(true)
      expect(theme.audit.failures).toEqual([])
      expect(theme.audit.minRatio, `brand ${brand}`).toBeGreaterThanOrEqual(4.5)
      expect(theme.audit.light.length).toBe(auditedContrastPairs().length)
      expect(theme.audit.dark.length).toBe(auditedContrastPairs().length)
      // Light and dark define identical token key sets
      expect(Object.keys(theme.light).sort()).toEqual(Object.keys(theme.dark).sort())
    }
  })

  it('supports analogous, complementary, and triadic harmonies with distinct secondary colors', () => {
    const harmonies: BrandHarmony[] = ['analogous', 'complementary', 'triadic']
    const secondaries = harmonies.map(harmony => {
      const generated = generateThemeFromBrand('#2563eb', { harmony })
      expect(generated.harmony).toBe(harmony)
      expect(generated.audit.passes).toBe(true)
      return generated.light.secondary
    })
    expect(new Set(secondaries).size).toBe(3)
  })

  it('detects contrast failures accurately in auditThemeContrast', () => {
    const generated = generateThemeFromBrand('#2563eb')
    const brokenLight = { ...generated.light, primary: '#ffff00', 'primary-foreground': '#ffffff' }
    const audit = auditThemeContrast({ light: brokenLight, dark: generated.dark })
    expect(audit.passes).toBe(false)
    expect(audit.failures.some(f => f.scheme === 'light' && f.foregroundToken === 'primary-foreground' && f.backgroundToken === 'primary')).toBe(true)
  })

  it('formats drop-in CSS with optional scope selector and rejects invalid brand input', () => {
    const theme = generateThemeFromBrand('#0f766e')
    const css = formatGeneratedThemeCss(theme, { scopeSelector: '[data-tenant="acme"]' })
    expect(css).toContain('[data-tenant="acme"]:not([data-theme="dark"], .dark)')
    expect(css).toContain('[data-tenant="acme"][data-theme="dark"]')
    expect(css).toContain('--um-primary:')
    expect(css).toContain('--um-danger-solid: var(--um-danger-600);')

    expect(() => generateThemeFromBrand('not-a-color')).toThrow(/Invalid opaque brand color/)
    expect(() => generateThemeFromBrand('transparent')).toThrow(/Invalid opaque brand color/)
    expect(() => generateThemeFromBrand('rgba(0, 0, 0, 0.5)')).toThrow(/Invalid opaque brand color/)
  })

  // Computed here from the CSS values, not with the audit of the generator.
  const luminance = (hex: string) => [1, 3, 5]
    .map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index]!, 0)
  const contrast = (a: string, b: string) => {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number]
    return (high + 0.05) / (low + 0.05)
  }
  const over = (top: string, bottom: string, opacity: number) => '#' + [1, 3, 5].map(at =>
    Math.round(parseInt(top.slice(at, at + 2), 16) * opacity + parseInt(bottom.slice(at, at + 2), 16) * (1 - opacity)).toString(16).padStart(2, '0')).join('')

  it.each(['#ffff00', '#fffef5', '#050505', '#808080', '#ff0000'])('keeps links, flat buttons, helper texts and the focus ring readable for %s', brand => {
    const theme = generateThemeFromBrand(brand)
    for (const scheme of ['light', 'dark'] as const) {
      const color = (name: string) => formatColor(parseColor(theme[scheme][name])!)
      for (const surface of ['background', 'content1']) {
        for (const text of ['primary', 'secondary', 'success', 'warning', 'danger', 'default-500']) {
          expect(contrast(color(text), color(surface)), `${scheme} ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5)
        }
        for (const [text, tint, opacity] of [['primary-800', 'primary', 0.2], ['warning-800', 'warning', 0.2], ['danger-700', 'danger', 0.2], ['default-700', 'default', 0.4]] as const) {
          expect(contrast(color(text), over(color(tint), color(surface), opacity)), `${scheme} flat ${tint} on ${surface}`).toBeGreaterThanOrEqual(4.5)
        }
      }
      for (const surface of ['background', 'content1', 'content2', 'content3', 'content4']) {
        expect(contrast(color('focus'), color(surface)), `${scheme} focus on ${surface}`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('does not pass a theme in which it found nothing to check', () => {
    expect(auditThemeContrast({ light: {}, dark: { 'my-color': '#fff' } }).passes).toBe(false)
  })
})

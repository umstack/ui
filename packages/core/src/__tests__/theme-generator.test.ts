// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  auditedContrastPairs,
  auditThemeContrast,
  formatGeneratedThemeCss,
  generateThemeFromBrand,
  type BrandHarmony,
} from '../theme-generator.js'

describe('brand theme generator and contrast audit (item 675)', () => {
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
    ]

    for (const brand of brands) {
      const theme = generateThemeFromBrand(brand)
      expect(theme.audit.passes, `brand ${brand} failures: ${JSON.stringify(theme.audit.failures)}`).toBe(true)
      expect(theme.audit.failures).toEqual([])
      expect(theme.audit.minRatio, `brand ${brand}`).toBeGreaterThanOrEqual(4.5)
      expect(theme.audit.light.length).toBe(auditedContrastPairs.length)
      expect(theme.audit.dark.length).toBe(auditedContrastPairs.length)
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
})

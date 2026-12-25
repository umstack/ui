// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createEmailStyles, formatInlineStyle, renderEmailHtml, resolveEmailTheme } from '../email-styles.js'
import { generateThemeFromBrand } from '../theme-generator.js'

describe('inline email styles from design values (item 684)', () => {
  it('resolves all email tokens to hex colors and px units with zero CSS variables or hsl()', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const theme = resolveEmailTheme({ scheme })
      const serialized = JSON.stringify(theme)
      expect(serialized).not.toContain('var(--')
      expect(serialized).not.toContain('hsl(')
      expect(serialized).not.toContain('rem')
      expect(theme.background).toMatch(/^#[\da-f]{6}$/)
      expect(theme.colors.primary.bg).toMatch(/^#[\da-f]{6}$/)
      expect(theme.radiusMedium).toBe('12px')
      expect(theme.fontSizeSmall).toBe('14px')
    }
  })

  it('derives email styles directly from a brand-generated theme', () => {
    const brandTheme = generateThemeFromBrand('#0f766e')
    const kit = createEmailStyles({ scheme: 'light', tokens: brandTheme.light })
    const btn = formatInlineStyle(kit.button('primary', 'solid'))
    expect(btn).toContain('background-color:#')
    expect(btn).toContain('border-radius:12px')
    expect(btn).not.toContain('var(--')
    expect(btn).not.toContain('hsl(')
  })

  it('renders table-based HTML email with inline-only styles, RTL/Ukrainian support, and XSS escaping', () => {
    const html = renderEmailHtml({
      title: 'Підтвердження замовлення',
      preheader: 'Ваше замовлення #42 готове',
      badge: { text: 'Оновлення', color: 'success' },
      heading: 'Дякуємо, <script>alert(1)</script>!',
      paragraphs: ['Ваше замовлення успішно підтверджено.'],
      alert: { text: 'Доставка завтра з 10:00 до 14:00.', color: 'warning' },
      action: { label: 'Переглянути', href: 'javascript:alert(1)', color: 'primary' },
      footer: 'Надіслано з umstack',
      lang: 'uk',
      dir: 'ltr',
    })

    expect(html).toContain('lang="uk" dir="ltr"')
    expect(html).toContain('Підтвердження замовлення')
    expect(html).not.toContain('<style')
    expect(html).not.toContain('var(--')
    expect(html).not.toContain('hsl(')
    // XSS & unsafe href neutralized
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).not.toContain('javascript:alert(1)')
    expect(html).toContain('href="#"')
  })
})

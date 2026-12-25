// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createEmailStyles, formatInlineStyle, renderEmailHtml, resolveEmailTheme } from '../email-styles.js'
import { generateThemeFromBrand } from '../theme-generator.js'

describe('inline email styles from design values', () => {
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

  const content = {
    title: 'Order', heading: 'Order 42', paragraphs: ['Your order is ready.'], preheader: 'Ready',
    badge: { text: 'New' }, alert: { text: 'Pay today.', color: 'warning' as const },
    action: { label: 'Open', href: 'https://example.com/?a=1&b="2"', color: 'danger' as const }, footer: 'Shop',
  }
  /** Every start tag with its attributes, read the way a mail client reads them. */
  const tags = (html: string) => [...html.matchAll(/<([a-z][\w]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>/g)]
    .map(match => ({ name: match[1]!, attributes: Object.fromEntries([...match[2]!.matchAll(/([\w-]+)="([^"]*)"/g)].map(a => [a[1], a[2]!])) }))

  it('keeps every style attribute whole, whatever the font is', () => {
    for (const fontFamily of [undefined, '"Segoe UI", Inter', 'x" onload="alert(1)', "a'b, </style><b>, url(x), Ubuntu"]) {
      const html = renderEmailHtml(content, { fontFamily })
      // Nothing is left over when all well-formed tags, comments and texts are taken out.
      const rest = html.replace(/<!--.*?-->|<!doctype html>/g, '').replace(/<\/?[a-z][\w]*(?:\s+[\w-]+(?:="[^"<>]*")?)*\s*>/g, '')
      expect(rest).not.toMatch(/[<>"]/)
      expect(html).not.toMatch(/onload|url\(/)
      const link = tags(html).find(tag => tag.name === 'a')!
      expect(link.attributes.style).toMatch(/font-family:[^;"]+;font-size:14px;.*text-decoration:none$/)
    }
    expect(resolveEmailTheme({ fontFamily: '"Segoe UI", a<b, Inter' }).fontFamily).toBe("'Segoe UI', Inter")
    expect(formatInlineStyle({ color: 'red;background:url(x)', margin: '0' })).toBe('margin:0')
  })

  it('has the values of theme.css in both themes', () => {
    const css = readFileSync(new URL('../css/theme.css', import.meta.url), 'utf8')
    const [light, dark] = css.split(':where([data-theme="dark"], .dark) {') as [string, string]
    for (const [scheme, block] of [['light', light], ['dark', dark]] as const) {
      const tokens = Object.fromEntries([...block.matchAll(/--um-([\w-]+):\s*([^;]+);/g)].map(match => [match[1]!, match[2]!]))
      expect(resolveEmailTheme({ scheme })).toEqual(resolveEmailTheme({ scheme, tokens }))
    }
  })

  it('uses the readable danger color and its own text color for a solid danger button', () => {
    const tokens = { danger: '#ff8888', 'danger-foreground': '#000000', 'danger-solid': '#990022', 'danger-solid-foreground': '#ffffff' }
    expect(createEmailStyles({ tokens }).button('danger')).toMatchObject({ backgroundColor: '#990022', color: '#ffffff' })
    expect(createEmailStyles({ tokens: { danger: '#ff8888', 'danger-foreground': '#000000' } }).button('danger')).toMatchObject({ backgroundColor: '#ff8888', color: '#000000' })
  })

  it('works without what mail clients leave out', () => {
    const html = renderEmailHtml(content, { scheme: 'dark' })
    expect(html).not.toMatch(/display:(?:flex|grid)|var\(|<style|<link|position:|calc\(/)
    // Outlook for Windows: fixed width without max-width, and padding on cells.
    expect(html).toMatch(/<!--\[if mso\]><table [^>]*width="600"[^>]*><tr><td><!\[endif\]-->/)
    expect(html).toMatch(/<td bgcolor="#[\da-f]{6}" style="[^"]*mso-padding-alt:10px 18px"><a /)
    expect(html).toMatch(/<td bgcolor="#[\da-f]{6}" style="padding:12px 16px;[^"]*">Pay today\./)
    // Dark mode: the email says which scheme it has, and no text relies on a color from the client.
    expect(html).toContain('<meta name="color-scheme" content="dark">')
    expect(createEmailStyles().button('primary', 'bordered').backgroundColor).toMatch(/^#/)
    // Webmail drops <html> and <body>.
    const wrapper = tags(html).find(tag => tag.name === 'table')!
    expect(wrapper.attributes).toMatchObject({ lang: 'en', dir: 'ltr', bgcolor: resolveEmailTheme({ scheme: 'dark' }).surfaceMuted })
  })

  it('puts table headings on the side where reading starts', () => {
    expect(createEmailStyles().th.textAlign).toBe('left')
    expect(createEmailStyles({ dir: 'rtl' }).th.textAlign).toBe('right')
    expect(renderEmailHtml({ ...content, dir: 'rtl' })).toContain('<tr><td align="right">')
  })

  it('escapes the values of a ready-made theme, also when they hide behind character references', () => {
    const attack = '"><img src=x onerror=alert(1)>'
    const theme = resolveEmailTheme()
    const html = renderEmailHtml(content, {
      ...theme,
      scheme: attack as 'light', surface: attack, surfaceMuted: attack, radiusMedium: attack, fontFamily: attack,
      foreground: 'red&#59background:url(https://evil.example)',
      colors: { ...theme.colors, warning: { bg: attack, fg: attack, subtleBg: attack, label: attack }, danger: { bg: attack, fg: attack, subtleBg: attack, label: attack } },
    })
    expect(html).not.toContain('<img')
    expect(html).not.toMatch(/url\(|&#59/)
    expect(html.replace(/<!--.*?-->|<!doctype html>/g, '').replace(/<\/?[a-z][\w]*(?:\s+[\w-]+(?:="[^"<>]*")?)*\s*>/g, '')).not.toMatch(/[<>"]/)
    expect(resolveEmailTheme({ scheme: attack as 'light' }).scheme).toBe('light')
    expect(formatInlineStyle({ color: 'red\\3b x', margin: '0' })).toBe('margin:0')
  })
})

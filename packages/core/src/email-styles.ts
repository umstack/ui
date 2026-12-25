import { formatColor, parseColor, type RgbaColor } from './color.js'
import type { SemanticColor } from './types.js'

export interface EmailTheme {
  readonly scheme: 'light' | 'dark'
  readonly dir: 'ltr' | 'rtl'
  readonly background: string
  readonly surface: string
  readonly surfaceMuted: string
  readonly foreground: string
  readonly mutedForeground: string
  readonly border: string
  readonly fontFamily: string
  readonly fontSizeTiny: string
  readonly fontSizeSmall: string
  readonly fontSizeMedium: string
  readonly fontSizeLarge: string
  readonly lineHeightSmall: string
  readonly lineHeightMedium: string
  readonly lineHeightLarge: string
  readonly radiusSmall: string
  readonly radiusMedium: string
  readonly radiusLarge: string
  readonly colors: Readonly<Record<SemanticColor, { readonly bg: string; readonly fg: string; readonly subtleBg: string; readonly label: string }>>
}

export interface EmailThemeOptions {
  readonly scheme?: 'light' | 'dark'
  /** Optional `--um-*` token map (e.g. `theme.light` or `theme.dark` from `generateThemeFromBrand`). */
  readonly tokens?: Readonly<Record<string, string>>
  /** Font names separated by commas. Names with other characters than letters, digits, spaces, `-` and `_` are left out. */
  readonly fontFamily?: string
  /** Reading direction. Email clients do not know logical properties such as `text-align: start`. */
  readonly dir?: 'ltr' | 'rtl'
}

// Copied from `theme.css`, because an email is rendered where there is no stylesheet. A test compares the two.
const DEFAULT_LIGHT_TOKENS: Readonly<Record<string, string>> = {
  background: 'hsl(0 0% 100%)',
  content1: 'hsl(0 0% 100%)',
  content2: 'hsl(240 4.76% 95.88%)',
  foreground: 'hsl(201.82 24.44% 8.82%)',
  'foreground-600': 'hsl(240 5.2% 33.92%)',
  'default-200': 'hsl(240 5.88% 90%)',
  default: 'hsl(240 4.88% 83.92%)',
  'default-foreground': 'hsl(0 0% 0%)',
  'default-100': 'hsl(240 4.76% 95.88%)',
  'default-700': 'hsl(240 5.26% 26.08%)',
  primary: 'hsl(212.02 100% 46.67%)',
  'primary-foreground': 'hsl(0 0% 100%)',
  'primary-50': 'hsl(212.5 92.31% 94.9%)',
  'primary-700': 'hsl(212.24 100% 28.82%)',
  secondary: 'hsl(270 66.67% 47.06%)',
  'secondary-foreground': 'hsl(0 0% 100%)',
  'secondary-50': 'hsl(270 61.54% 94.9%)',
  'secondary-700': 'hsl(270 66.67% 28.24%)',
  success: 'hsl(145.96 79.46% 43.92%)',
  'success-foreground': 'hsl(0 0% 0%)',
  'success-50': 'hsl(146.67 64.29% 94.51%)',
  'success-800': 'hsl(146.2 79.78% 17.45%)',
  warning: 'hsl(37.03 91.27% 55.1%)',
  'warning-foreground': 'hsl(0 0% 0%)',
  'warning-50': 'hsl(54.55 91.67% 95.29%)',
  'warning-800': 'hsl(37.14 75% 21.96%)',
  'danger-solid': 'hsl(339 86.54% 40.78%)',
  'danger-solid-foreground': 'hsl(0 0% 100%)',
  'danger-50': 'hsl(339.13 92% 95.1%)',
  'danger-700': 'hsl(339.11 85.99% 30.78%)',
  'font-size-tiny': '0.75rem',
  'font-size-small': '0.875rem',
  'font-size-medium': '1rem',
  'font-size-large': '1.125rem',
  'line-height-small': '1.25rem',
  'line-height-medium': '1.5rem',
  'line-height-large': '1.75rem',
  'radius-small': '8px',
  'radius-medium': '12px',
  'radius-large': '14px',
}

const DEFAULT_DARK_TOKENS: Readonly<Record<string, string>> = {
  background: 'hsl(0 0% 0%)',
  content1: 'hsl(240 5.88% 10%)',
  content2: 'hsl(240 3.7% 15.88%)',
  foreground: 'hsl(210 5.56% 92.94%)',
  'foreground-600': 'hsl(240 4.88% 83.92%)',
  'default-200': 'hsl(240 5.26% 26.08%)',
  default: 'hsl(240 5.26% 26.08%)',
  'default-foreground': 'hsl(0 0% 100%)',
  'default-100': 'hsl(240 3.7% 15.88%)',
  'default-700': 'hsl(240 5.88% 90%)',
  primary: 'hsl(212.02 100% 46.67%)',
  'primary-foreground': 'hsl(0 0% 100%)',
  'primary-50': 'hsl(211.84 100% 9.61%)',
  'primary-700': 'hsl(211.84 92.45% 79.22%)',
  secondary: 'hsl(270 59.26% 57.65%)',
  'secondary-foreground': 'hsl(0 0% 100%)',
  'secondary-50': 'hsl(270 66.67% 9.41%)',
  'secondary-700': 'hsl(270 59.26% 78.82%)',
  success: 'hsl(145.96 79.46% 43.92%)',
  'success-foreground': 'hsl(0 0% 0%)',
  'success-50': 'hsl(145.71 77.78% 8.82%)',
  'success-800': 'hsl(145.71 61.4% 88.82%)',
  warning: 'hsl(37.03 91.27% 55.1%)',
  'warning-foreground': 'hsl(0 0% 0%)',
  'warning-50': 'hsl(37.14 75% 10.98%)',
  'warning-800': 'hsl(37.14 91.3% 90.98%)',
  'danger-solid': 'hsl(339 86.54% 40.78%)',
  'danger-solid-foreground': 'hsl(0 0% 100%)',
  'danger-50': 'hsl(340 84.91% 10.39%)',
  'danger-700': 'hsl(339.33 90% 80.39%)',
  'font-size-tiny': '0.75rem',
  'font-size-small': '0.875rem',
  'font-size-medium': '1rem',
  'font-size-large': '1.125rem',
  'line-height-small': '1.25rem',
  'line-height-medium': '1.5rem',
  'line-height-large': '1.75rem',
  'radius-small': '8px',
  'radius-medium': '12px',
  'radius-large': '14px',
}

const DEFAULT_EMAIL_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

/** Keeps the names that are safe in a `style` attribute, with single quotes, because the attribute has double ones. */
function emailFontFamily(input: string | undefined): string {
  const names = (input ?? '').split(',')
    .map(name => name.trim().replace(/^(["'])(.*)\1$/, '$2'))
    .filter(name => /^[\p{L}\p{N}-][\p{L}\p{N} _-]{0,59}$/u.test(name))
  return names.length > 0 ? names.map(name => name.includes(' ') ? `'${name}'` : name).join(', ') : DEFAULT_EMAIL_FONT
}

function compositeOnBackground(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  if (fg.alpha >= 1) return fg
  const a = fg.alpha
  return {
    red: Math.round(fg.red * a + bg.red * (1 - a)),
    green: Math.round(fg.green * a + bg.green * (1 - a)),
    blue: Math.round(fg.blue * a + bg.blue * (1 - a)),
    alpha: 1,
  }
}

function resolveColorHex(
  merged: Readonly<Record<string, string>>,
  key: string,
  fallback: string,
  surface: RgbaColor,
  depth = 0,
): string {
  const raw = merged[key] ?? fallback
  const ref = /^var\(\s*--um-([\w-]+)\s*\)$/.exec(raw)?.[1]
  if (ref && depth < 5) return resolveColorHex(merged, ref, fallback, surface, depth + 1)
  const parsed = parseColor(raw) ?? parseColor(fallback)!
  const opaque = compositeOnBackground(parsed, surface)
  return formatColor(opaque)
}

function toPx(raw: string | undefined, fallbackPx: number): string {
  if (!raw) return `${fallbackPx}px`
  const match = /^(\d+(?:\.\d+)?)(px|rem)$/.exec(raw.trim())
  if (!match) return `${fallbackPx}px`
  const amount = Number(match[1])
  const px = match[2] === 'rem' ? Math.round(amount * 16) : Math.round(amount)
  return `${px}px`
}

/**
 * Resolve umstack design tokens into flat, email-client-safe hex colors and `px` sizes
 * with zero CSS variables, `hsl()`, or `rem` units.
 */
export function resolveEmailTheme(options: EmailThemeOptions = {}): EmailTheme {
  const scheme = options.scheme === 'dark' ? 'dark' : 'light'
  const base = scheme === 'dark' ? DEFAULT_DARK_TOKENS : DEFAULT_LIGHT_TOKENS
  const normalizedOverrides: Record<string, string> = {}
  if (options.tokens) {
    for (const [k, v] of Object.entries(options.tokens)) {
      normalizedOverrides[k.startsWith('--um-') ? k.slice('--um-'.length) : k] = v
    }
  }
  const merged = { ...base, ...normalizedOverrides }
  const bgRgba = parseColor(merged.background ?? base.background!) ?? { red: 255, green: 255, blue: 255, alpha: 1 }

  const background = resolveColorHex(merged, 'background', base.background!, bgRgba)
  const surface = resolveColorHex(merged, 'content1', base.content1!, bgRgba)
  const surfaceMuted = resolveColorHex(merged, 'content2', base.content2!, bgRgba)
  const foreground = resolveColorHex(merged, 'foreground', base.foreground!, bgRgba)
  const mutedForeground = resolveColorHex(merged, 'foreground-600', base['foreground-600']!, bgRgba)
  const border = resolveColorHex(merged, 'default-200', base['default-200']!, bgRgba)

  const pair = (color: SemanticColor, labelStep: string, subtleStep: string, bgKey: string = color) => ({
    bg: resolveColorHex(merged, bgKey, base[bgKey] ?? base[`${color}-solid`]!, bgRgba),
    fg: resolveColorHex(merged, `${bgKey}-foreground`, base[`${bgKey}-foreground`] ?? base[`${color}-solid-foreground`]!, bgRgba),
    subtleBg: resolveColorHex(merged, `${color}-${subtleStep}`, base[`${color}-${subtleStep}`]!, bgRgba),
    label: resolveColorHex(merged, `${color}-${labelStep}`, base[`${color}-${labelStep}`]!, bgRgba),
  })
  // Solid danger has its own token, because white text on plain danger is hard to read.
  const dangerKey = normalizedOverrides.danger && !normalizedOverrides['danger-solid'] ? 'danger' : 'danger-solid'

  return {
    scheme,
    // rtl: the caller names the direction; an email has no document to read it from.
    dir: options.dir === 'rtl' ? 'rtl' : 'ltr',
    background,
    surface,
    surfaceMuted,
    foreground,
    mutedForeground,
    border,
    fontFamily: emailFontFamily(options.fontFamily),
    fontSizeTiny: toPx(merged['font-size-tiny'], 12),
    fontSizeSmall: toPx(merged['font-size-small'], 14),
    fontSizeMedium: toPx(merged['font-size-medium'], 16),
    fontSizeLarge: toPx(merged['font-size-large'], 18),
    lineHeightSmall: toPx(merged['line-height-small'], 20),
    lineHeightMedium: toPx(merged['line-height-medium'], 24),
    lineHeightLarge: toPx(merged['line-height-large'], 28),
    radiusSmall: toPx(merged['radius-small'], 8),
    radiusMedium: toPx(merged['radius-medium'], 12),
    radiusLarge: toPx(merged['radius-large'], 14),
    colors: {
      default: pair('default', '700', '100'),
      primary: pair('primary', '700', '50'),
      secondary: pair('secondary', '700', '50'),
      success: pair('success', '800', '50'),
      warning: pair('warning', '800', '50'),
      danger: pair('danger', '700', '50', dangerKey),
    },
  }
}

export type InlineStyleMap = Readonly<Record<string, string>>

/**
 * Convert a camelCase or kebab-case style object into a deterministic inline `style` attribute value.
 * The result is safe between double quotes; a value that could start another declaration or tag is left out.
 */
export function formatInlineStyle(styles: InlineStyleMap): string {
  return Object.entries(styles)
    .filter(([prop, value]) => value !== '' && /^[\w-]+$/.test(prop) && !/[;{}<>&\\]/.test(value))
    .map(([prop, value]) => {
      const cssProp = prop.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)
      return `${cssProp}:${value.replaceAll('"', "'")}`
    })
    .join(';')
}

export interface EmailStyleKit {
  readonly theme: EmailTheme
  readonly body: InlineStyleMap
  /** For the cell of a full-width table around the email. Some clients drop the styles of `<body>`. */
  readonly wrapper: InlineStyleMap
  readonly container: InlineStyleMap
  readonly card: InlineStyleMap
  readonly cardHeader: InlineStyleMap
  readonly cardBody: InlineStyleMap
  readonly cardFooter: InlineStyleMap
  readonly heading: InlineStyleMap
  readonly text: InlineStyleMap
  readonly mutedText: InlineStyleMap
  readonly link: InlineStyleMap
  readonly divider: InlineStyleMap
  readonly code: InlineStyleMap
  readonly table: InlineStyleMap
  readonly th: InlineStyleMap
  readonly td: InlineStyleMap
  readonly button: (color?: SemanticColor, variant?: 'solid' | 'bordered') => InlineStyleMap
  readonly badge: (color?: SemanticColor) => InlineStyleMap
  readonly alert: (color?: SemanticColor) => InlineStyleMap
}

/** Build inline-only email style objects derived from the resolved umstack design values. */
export function createEmailStyles(themeOrOptions?: EmailTheme | EmailThemeOptions): EmailStyleKit {
  const theme: EmailTheme = themeOrOptions && 'colors' in themeOrOptions
    ? themeOrOptions
    : resolveEmailTheme(themeOrOptions)
  // rtl: an email has no logical properties, so the side follows the direction of the theme.
  const startSide = theme.dir === 'rtl' ? 'right' : 'left'

  return {
    theme,
    body: {
      margin: '0',
      padding: '0',
      backgroundColor: theme.surfaceMuted,
      color: theme.foreground,
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSizeMedium,
      lineHeight: theme.lineHeightMedium,
    },
    wrapper: {
      padding: '24px 12px',
      backgroundColor: theme.surfaceMuted,
      color: theme.foreground,
    },
    container: {
      width: '100%',
      maxWidth: '600px',
      margin: '0 auto',
      borderCollapse: 'collapse',
    },
    card: {
      width: '100%',
      backgroundColor: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: theme.radiusLarge,
      borderCollapse: 'separate',
    },
    cardHeader: {
      padding: '20px 24px 12px 24px',
      borderBottom: `1px solid ${theme.border}`,
    },
    cardBody: {
      padding: '20px 24px',
    },
    cardFooter: {
      padding: '12px 24px 20px 24px',
      borderTop: `1px solid ${theme.border}`,
    },
    heading: {
      margin: '0 0 8px 0',
      color: theme.foreground,
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSizeLarge,
      lineHeight: theme.lineHeightLarge,
      fontWeight: '600',
    },
    text: {
      margin: '0 0 12px 0',
      color: theme.foreground,
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSizeSmall,
      lineHeight: theme.lineHeightSmall,
    },
    mutedText: {
      margin: '0',
      color: theme.mutedForeground,
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSizeTiny,
      lineHeight: theme.lineHeightSmall,
    },
    link: {
      color: theme.colors.primary.label,
      textDecoration: 'underline',
    },
    divider: {
      border: '0',
      borderTop: `1px solid ${theme.border}`,
      margin: '16px 0',
    },
    code: {
      display: 'inline-block',
      padding: '2px 6px',
      backgroundColor: theme.surfaceMuted,
      color: theme.foreground,
      borderRadius: theme.radiusSmall,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      fontSize: theme.fontSizeTiny,
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSizeSmall,
    },
    th: {
      padding: '8px 12px',
      textAlign: startSide,
      color: theme.mutedForeground,
      backgroundColor: theme.surfaceMuted,
      borderBottom: `1px solid ${theme.border}`,
      fontWeight: '600',
      fontSize: theme.fontSizeTiny,
    },
    td: {
      padding: '10px 12px',
      color: theme.foreground,
      borderBottom: `1px solid ${theme.border}`,
    },
    button(color = 'primary', variant = 'solid') {
      const palette = theme.colors[color]
      if (variant === 'bordered') {
        return {
          display: 'inline-block',
          padding: '10px 18px',
          // A client with a dark mode changes text and background together only when both are set.
          backgroundColor: theme.surface,
          color: palette.label,
          border: `2px solid ${palette.bg}`,
          borderRadius: theme.radiusMedium,
          fontFamily: theme.fontFamily,
          fontSize: theme.fontSizeSmall,
          lineHeight: theme.lineHeightSmall,
          fontWeight: '600',
          textDecoration: 'none',
        }
      }
      return {
        display: 'inline-block',
        padding: '10px 18px',
        backgroundColor: palette.bg,
        color: palette.fg,
        border: `1px solid ${palette.bg}`,
        borderRadius: theme.radiusMedium,
        fontFamily: theme.fontFamily,
        fontSize: theme.fontSizeSmall,
        lineHeight: theme.lineHeightSmall,
        fontWeight: '600',
        textDecoration: 'none',
      }
    },
    badge(color = 'primary') {
      const palette = theme.colors[color]
      return {
        display: 'inline-block',
        padding: '2px 8px',
        backgroundColor: palette.subtleBg,
        color: palette.label,
        borderRadius: '9999px',
        fontFamily: theme.fontFamily,
        fontSize: theme.fontSizeTiny,
        fontWeight: '600',
      }
    },
    alert(color = 'primary') {
      const palette = theme.colors[color]
      return {
        padding: '12px 16px',
        backgroundColor: palette.subtleBg,
        color: palette.label,
        border: `1px solid ${palette.bg}`,
        borderRadius: theme.radiusMedium,
        fontFamily: theme.fontFamily,
        fontSize: theme.fontSizeSmall,
        lineHeight: theme.lineHeightSmall,
      }
    },
  }
}

export interface EmailTemplateContent {
  readonly title: string
  readonly preheader?: string
  readonly badge?: { readonly text: string; readonly color?: SemanticColor }
  readonly heading: string
  readonly paragraphs: readonly string[]
  readonly alert?: { readonly text: string; readonly color?: SemanticColor }
  readonly action?: { readonly label: string; readonly href: string; readonly color?: SemanticColor }
  readonly footer?: string
  readonly dir?: 'ltr' | 'rtl'
  readonly lang?: string
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function safeHref(url: string): string {
  const trimmed = url.trim()
  if (/^(?:https?:|mailto:)/i.test(trimmed)) return escapeHtml(trimmed)
  return '#'
}

const tableAttributes = 'role="presentation" cellpadding="0" cellspacing="0" border="0"'

/**
 * Render a complete, table-based HTML email using only inline styles derived from umstack
 * design values: no `<style>`, CSS variables, flexbox or grid. Outlook for Windows shows square
 * corners and a badge without inner space. Clients with a dark mode can still change the colors.
 */
export function renderEmailHtml(content: EmailTemplateContent, themeOrOptions?: EmailTheme | EmailThemeOptions): string {
  // rtl: email HTML is rendered from explicit template direction without browser DOM.
  const dir = (content.dir ?? themeOrOptions?.dir) === 'rtl' ? 'rtl' : 'ltr'
  const styles = createEmailStyles({ ...themeOrOptions, dir })
  // A ready-made theme can come from anywhere, so its values are escaped like the texts.
  const { theme } = styles
  const attribute = (value: string | undefined) => escapeHtml(value ?? '')
  const scheme = theme.scheme === 'dark' ? 'dark' : 'light'
  const lang = content.lang && /^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(content.lang) ? content.lang : 'en'

  const preheader = content.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(content.preheader)}</div>`
    : ''
  const badge = content.badge
    ? `<div style="margin:0 0 8px 0"><span style="${formatInlineStyle(styles.badge(content.badge.color))}">${escapeHtml(content.badge.text)}</span></div>`
    : ''
  const paragraphs = content.paragraphs
    .map(p => `<p style="${formatInlineStyle(styles.text)}">${escapeHtml(p)}</p>`)
    .join('')
  // Outlook for Windows ignores padding on `<div>` and `<a>`, so both boxes are table cells.
  const alertColors = theme.colors[content.alert?.color ?? 'primary']
  const alert = content.alert
    ? `<table ${tableAttributes} width="100%" style="margin:0 0 12px 0"><tr><td bgcolor="${attribute(alertColors.subtleBg)}" style="${formatInlineStyle(styles.alert(content.alert.color))}">${escapeHtml(content.alert.text)}</td></tr></table>`
    : ''
  const buttonStyle = styles.button(content.action?.color)
  const action = content.action
    ? `<table ${tableAttributes}><tr><td bgcolor="${attribute(buttonStyle.backgroundColor)}" style="${formatInlineStyle({ borderRadius: theme.radiusMedium, 'mso-padding-alt': buttonStyle.padding! })}"><a href="${safeHref(content.action.href)}" style="${formatInlineStyle(buttonStyle)}">${escapeHtml(content.action.label)}</a></td></tr></table>`
    : ''
  const footer = content.footer
    ? `<tr><td style="${formatInlineStyle(styles.cardFooter)}"><p style="${formatInlineStyle(styles.mutedText)}">${escapeHtml(content.footer)}</p></td></tr>`
    : ''

  // `lang` and `dir` are on the table too, because webmail keeps only the content of `<body>`.
  // Outlook for Windows does not know `max-width`, so it gets its own table of 600px.
  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="${scheme}">
<meta name="supported-color-schemes" content="${scheme}">
<title>${escapeHtml(content.title)}</title>
</head>
<body style="${formatInlineStyle(styles.body)}">
${preheader}
<table ${tableAttributes} width="100%" bgcolor="${attribute(theme.surfaceMuted)}" lang="${lang}" dir="${dir}" style="${formatInlineStyle({ backgroundColor: theme.surfaceMuted })}">
<tr><td align="center" style="${formatInlineStyle(styles.wrapper)}">
<!--[if mso]><table ${tableAttributes} width="600" align="center"><tr><td><![endif]-->
<table ${tableAttributes} width="100%" align="center" dir="${dir}" style="${formatInlineStyle(styles.container)}">
<tr><td align="${styles.th.textAlign}">
<table ${tableAttributes} width="100%" bgcolor="${attribute(theme.surface)}" style="${formatInlineStyle(styles.card)}">
<tr><td style="${formatInlineStyle(styles.cardHeader)}">${badge}<h1 style="${formatInlineStyle(styles.heading)}">${escapeHtml(content.heading)}</h1></td></tr>
<tr><td style="${formatInlineStyle(styles.cardBody)}">${paragraphs}${alert}${action}</td></tr>
${footer}
</table>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`
}

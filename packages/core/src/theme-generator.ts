import { formatColor, parseColor, type RgbaColor } from './color.js'
import { colorContrastRatio } from './color-vision.js'
import { themeScopeSelectors } from './theme-scope.js'

export type BrandHarmony = 'analogous' | 'complementary' | 'triadic'

export interface BrandThemeOptions {
  /** Hue relationship for the derived secondary color (default: `'analogous'`). */
  harmony?: BrandHarmony
  /** Minimum WCAG contrast ratio for every text/background pair (default: `4.5`). */
  minContrast?: number
}

export interface ContrastPairResult {
  readonly scheme: 'light' | 'dark'
  readonly foregroundToken: string
  readonly backgroundToken: string
  readonly foreground: string
  readonly background: string
  readonly ratio: number
  readonly passes: boolean
}

export interface ThemeContrastAudit {
  readonly passes: boolean
  readonly minContrast: number
  readonly minRatio: number
  readonly light: readonly ContrastPairResult[]
  readonly dark: readonly ContrastPairResult[]
  readonly failures: readonly ContrastPairResult[]
}

export interface GeneratedTheme {
  readonly brand: string
  readonly harmony: BrandHarmony
  readonly light: Readonly<Record<string, string>>
  readonly dark: Readonly<Record<string, string>>
  readonly audit: ThemeContrastAudit
}

interface Hsl {
  h: number
  s: number
  l: number
}

const WHITE: RgbaColor = { red: 255, green: 255, blue: 255, alpha: 1 }
const BLACK: RgbaColor = { red: 0, green: 0, blue: 0, alpha: 1 }

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const

const round = (value: number, digits = 2) => Number(value.toFixed(digits))
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const wrapHue = (hue: number) => ((hue % 360) + 360) % 360

function rgbToHsl({ red, green, blue }: RgbaColor): Hsl {
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const delta = max - min
  if (delta === 0) return { h: 0, s: 0, l: l * 100 }
  const s = delta / (1 - Math.abs(2 * l - 1))
  let h = 0
  if (max === r) h = ((g - b) / delta) % 6
  else if (max === g) h = (b - r) / delta + 2
  else h = (r - g) / delta + 4
  return { h: wrapHue(h * 60), s: clamp(s * 100, 0, 100), l: clamp(l * 100, 0, 100) }
}

function hslToRgb(h: number, s: number, l: number): RgbaColor {
  const hue = wrapHue(h)
  const sat = clamp(s, 0, 100) / 100
  const lig = clamp(l, 0, 100) / 100
  const chroma = sat * Math.min(lig, 1 - lig)
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12
    return Math.round(clamp((lig - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255, 0, 255))
  }
  return { red: channel(0), green: channel(8), blue: channel(4), alpha: 1 }
}

function formatHsl(h: number, s: number, l: number, alpha?: number): string {
  const base = `${round(wrapHue(h))} ${round(clamp(s, 0, 100))}% ${round(clamp(l, 0, 100))}%`
  return alpha !== undefined && alpha < 1 ? `hsl(${base} / ${round(alpha, 3)})` : `hsl(${base})`
}

function bestForeground(bg: RgbaColor): RgbaColor {
  return colorContrastRatio(WHITE, bg) >= colorContrastRatio(BLACK, bg) ? WHITE : BLACK
}

/**
 * Adjust the lightness of an HSL color toward `direction` (`-1` darker, `+1` lighter)
 * until its contrast against every `backgrounds` surface meets `minContrast`.
 */
function ensureContrastAgainst(
  hsl: Hsl,
  backgrounds: readonly RgbaColor[],
  minContrast: number,
  direction: -1 | 1,
): Hsl {
  const meets = (candidate: Hsl) => {
    const rgb = hslToRgb(candidate.h, candidate.s, candidate.l)
    return backgrounds.every(bg => colorContrastRatio(rgb, bg) >= minContrast)
  }
  if (meets(hsl)) return hsl

  let lo = direction === -1 ? 0 : hsl.l
  let hi = direction === -1 ? hsl.l : 100
  let best: Hsl = { h: hsl.h, s: hsl.s, l: direction === -1 ? 0 : 100 }
  for (let step = 0; step < 18; step++) {
    const mid = (lo + hi) / 2
    const candidate: Hsl = { h: hsl.h, s: hsl.s, l: mid }
    if (meets(candidate)) {
      best = candidate
      if (direction === -1) lo = mid
      else hi = mid
    } else {
      if (direction === -1) hi = mid
      else lo = mid
    }
  }
  return best
}

/** What is seen when `color` covers `surface` with this opacity, as the flat variants do. */
function tintOver(color: RgbaColor, surface: RgbaColor, opacity: number): RgbaColor {
  const mix = (top: number, bottom: number) => Math.round(top * opacity + bottom * (1 - opacity))
  return { red: mix(color.red, surface.red), green: mix(color.green, surface.green), blue: mix(color.blue, surface.blue), alpha: 1 }
}

function buildScale(base: Hsl, scheme: 'light' | 'dark'): Record<number, Hsl> {
  const lightSteps: Record<number, number> = {
    50: 96, 100: 90, 200: 80, 300: 69, 400: 58, 500: clamp(base.l, 22, 62), 600: 39, 700: 29, 800: 20, 900: 11,
  }
  const darkSteps: Record<number, number> = {
    50: 11, 100: 19, 200: 28, 300: 38, 400: clamp(base.l, 38, 66), 500: 59, 600: 70, 700: 80, 800: 90, 900: 95,
  }
  const steps = scheme === 'light' ? lightSteps : darkSteps
  const scale: Record<number, Hsl> = {}
  for (const shade of SHADES) {
    const satBoost = shade <= 200 || shade >= 800 ? Math.min(base.s, 88) : base.s
    scale[shade] = { h: base.h, s: satBoost, l: steps[shade]! }
  }
  return scale
}

function buildScheme(
  brandHsl: Hsl,
  harmony: BrandHarmony,
  scheme: 'light' | 'dark',
  minContrast: number,
): Record<string, string> {
  const tokens: Record<string, string> = {}
  const neutralHue = brandHsl.s < 8 ? 240 : brandHsl.h
  const neutralSat = brandHsl.s < 8 ? 5 : clamp(brandHsl.s * 0.12, 4, 12)
  const targetRatio = minContrast + 0.1
  const textDirection: -1 | 1 = scheme === 'light' ? -1 : 1

  // Surfaces
  const background = scheme === 'light'
    ? { h: neutralHue, s: Math.min(neutralSat, 6), l: 100 }
    : { h: neutralHue, s: Math.min(neutralSat, 10), l: 4 }
  const content1 = scheme === 'light'
    ? { h: neutralHue, s: Math.min(neutralSat, 6), l: 100 }
    : { h: neutralHue, s: neutralSat, l: 10 }
  const content2 = scheme === 'light'
    ? { h: neutralHue, s: neutralSat, l: 96 }
    : { h: neutralHue, s: neutralSat, l: 15 }
  const content3 = scheme === 'light'
    ? { h: neutralHue, s: neutralSat, l: 90 }
    : { h: neutralHue, s: neutralSat, l: 22 }
  const content4 = scheme === 'light'
    ? { h: neutralHue, s: neutralSat, l: 84 }
    : { h: neutralHue, s: neutralSat, l: 29 }

  const bgRgb = hslToRgb(background.h, background.s, background.l)
  const c1Rgb = hslToRgb(content1.h, content1.s, content1.l)
  const c2Rgb = hslToRgb(content2.h, content2.s, content2.l)
  const c3Rgb = hslToRgb(content3.h, content3.s, content3.l)
  const c4Rgb = hslToRgb(content4.h, content4.s, content4.l)
  const pageSurfaces = [bgRgb, c1Rgb]

  const fg = ensureContrastAgainst(
    { h: neutralHue, s: neutralSat, l: scheme === 'light' ? 10 : 94 },
    pageSurfaces,
    targetRatio,
    textDirection,
  )
  const fg600 = ensureContrastAgainst(
    { h: neutralHue, s: neutralSat, l: scheme === 'light' ? 35 : 78 },
    pageSurfaces,
    targetRatio,
    textDirection,
  )

  tokens['background'] = formatHsl(background.h, background.s, background.l)
  tokens['foreground'] = formatHsl(fg.h, fg.s, fg.l)
  tokens['overlay'] = 'hsl(0 0% 0%)'
  tokens['divider'] = scheme === 'light'
    ? formatHsl(neutralHue, neutralSat, 10, 0.15)
    : formatHsl(neutralHue, neutralSat, 96, 0.15)

  // Neutral foreground / default scale
  const neutralLightness = scheme === 'light'
    ? [98, 96, 90, 84, 65, 46, fg600.l, 26, 16, 10]
    : [10, 16, 26, 34, 48, 66, fg600.l, 90, 95, 98]
  const defaultBase = scheme === 'light'
    ? { h: neutralHue, s: neutralSat, l: 84 }
    : { h: neutralHue, s: neutralSat, l: 26 }
  const defaultRgb = hslToRgb(defaultBase.h, defaultBase.s, defaultBase.l)
  const neutral = SHADES.map((_, index): Hsl => ({ h: neutralHue, s: neutralSat, l: neutralLightness[index]! }))
  // Helper texts use the shades from 500 on, and flat default labels lie on their own tint.
  for (const index of [5, 6, 7, 8]) {
    const surfaces = index === 5 ? pageSurfaces : [...pageSurfaces, ...pageSurfaces.map(surface => tintOver(defaultRgb, surface, 0.4))]
    neutral[index] = ensureContrastAgainst(neutral[index]!, surfaces, targetRatio, textDirection)
  }
  const default100 = hslToRgb(neutralHue, neutralSat, neutral[1]!.l)
  SHADES.forEach((shade, index) => {
    const val = formatHsl(neutralHue, neutralSat, neutral[index]!.l)
    tokens[`foreground-${shade}`] = val
    tokens[`default-${shade}`] = val
  })

  const defaultFg = bestForeground(defaultRgb)
  tokens['default'] = formatHsl(defaultBase.h, defaultBase.s, defaultBase.l)
  tokens['default-foreground'] = formatHsl(...Object.values(rgbToHsl(defaultFg)) as [number, number, number])

  // Content surface pairs
  const contents: readonly [string, Hsl, RgbaColor, number][] = [
    ['content1', content1, c1Rgb, scheme === 'light' ? 10 : 96],
    ['content2', content2, c2Rgb, scheme === 'light' ? 16 : 95],
    ['content3', content3, c3Rgb, scheme === 'light' ? 22 : 92],
    ['content4', content4, c4Rgb, scheme === 'light' ? 24 : 88],
  ]
  for (const [name, surface, rgb, textL] of contents) {
    tokens[name] = formatHsl(surface.h, surface.s, surface.l)
    const textHsl = ensureContrastAgainst({ h: neutralHue, s: neutralSat, l: textL }, [rgb], targetRatio, textDirection)
    tokens[`${name}-foreground`] = formatHsl(textHsl.h, textHsl.s, textHsl.l)
  }

  // Brand primary & secondary + semantic families
  const harmonyOffset = harmony === 'complementary' ? 180 : harmony === 'triadic' ? 120 : 48
  const brandSat = brandHsl.s < 8 ? brandHsl.s : clamp(brandHsl.s, 45, 96)
  const primaryBase: Hsl = {
    h: brandHsl.h,
    s: brandSat,
    l: scheme === 'light' ? clamp(brandHsl.l, 26, 56) : clamp(brandHsl.l, 44, 68),
  }
  const secondaryBase: Hsl = {
    h: wrapHue(brandHsl.h + harmonyOffset),
    s: clamp(Math.max(brandSat * 0.85, 48), 35, 86),
    l: scheme === 'light' ? 45 : 60,
  }
  // Keep semantic hues distinct & recognizable while gently tinted toward the brand saturation.
  const semanticSat = clamp(brandHsl.s < 10 ? 68 : brandHsl.s * 0.85, 58, 86)
  const families: readonly [string, Hsl][] = [
    ['primary', primaryBase],
    ['secondary', secondaryBase],
    ['success', { h: 146, s: semanticSat, l: scheme === 'light' ? 42 : 48 }],
    ['warning', { h: 37, s: clamp(semanticSat + 8, 72, 92), l: scheme === 'light' ? 54 : 58 }],
    ['danger', { h: 342, s: clamp(semanticSat + 6, 74, 90), l: scheme === 'light' ? 50 : 56 }],
  ]

  for (const [name, brandBase] of families) {
    const scale = buildScale(brandBase, scheme)
    // Links, titles and error texts use the plain color as text, so a light brand gets darker on a light page.
    const base = ensureContrastAgainst(brandBase, pageSurfaces, targetRatio, textDirection)
    const baseRgb = hslToRgb(base.h, base.s, base.l)
    // Bordered, light, faded and flat variants put these shades on the page, on default-100 and on their own tint.
    const labelSurfaces = [...pageSurfaces, default100, ...pageSurfaces.map(surface => tintOver(baseRgb, surface, 0.2))]
    for (const shade of [700, 800, 900]) {
      scale[shade] = ensureContrastAgainst(scale[shade]!, labelSurfaces, targetRatio, textDirection)
    }
    if (name === 'danger') {
      const solidKey = scheme === 'light' ? 600 : 300
      scale[solidKey] = ensureContrastAgainst(scale[solidKey]!, [WHITE], targetRatio, -1)
    }

    for (const shade of SHADES) {
      const step = scale[shade]!
      tokens[`${name}-${shade}`] = formatHsl(step.h, step.s, step.l)
    }
    const fgRgb = bestForeground(baseRgb)
    const fgHsl = rgbToHsl(fgRgb)
    tokens[name] = formatHsl(base.h, base.s, base.l)
    tokens[`${name}-foreground`] = formatHsl(fgHsl.h, fgHsl.s, fgHsl.l)
  }

  // The focus ring has to stand out on every surface, not only on the page.
  const focus = ensureContrastAgainst(rgbToHsl(parseColor(tokens['primary'])!), [...pageSurfaces, c2Rgb, c3Rgb, c4Rgb], targetRatio, textDirection)
  tokens['focus'] = formatHsl(focus.h, focus.s, focus.l)
  tokens['danger-solid'] = scheme === 'light' ? 'var(--um-danger-600)' : 'var(--um-danger-300)'
  tokens['danger-solid-foreground'] = 'hsl(0 0% 100%)'

  return tokens
}

const pageTokens = ['background', 'content1'] as const
const colorFamilies = ['primary', 'secondary', 'success', 'warning', 'danger'] as const

/** `tint` lies over the background with this opacity, as in the flat variants. */
export type AuditedContrastPair = readonly [foreground: string, background: string, tint?: readonly [token: string, opacity: number]]

/**
 * The complete set of text-on-background token pairs, and the focus ring on every surface, audited in
 * every theme. A function, so an app that makes no theme does not ship the list.
 */
export function auditedContrastPairs(): readonly AuditedContrastPair[] {
  return [
    ['foreground', 'background'],
    ['content1-foreground', 'content1'],
    ['content2-foreground', 'content2'],
    ['content3-foreground', 'content3'],
    ['content4-foreground', 'content4'],
    ['default-foreground', 'default'],
    ['danger-solid-foreground', 'danger-solid'],
    ...['background', 'content1', 'content2', 'content3', 'content4'].map(surface => ['focus', surface] as const),
    ...pageTokens.flatMap((surface): AuditedContrastPair[] => [
      ['foreground-600', surface],
      ['default-500', surface],
      ['default-600', surface],
      ['default-700', surface, ['default', 0.4]],
    ]),
    ...colorFamilies.flatMap((family): AuditedContrastPair[] => {
      const label = `${family}-${family === 'success' || family === 'warning' ? 800 : 700}`
      const flatLabel = family === 'danger' ? label : `${family}-800`
      return [
        [`${family}-foreground`, family],
        [label, 'default-100'],
        ...pageTokens.flatMap((surface): AuditedContrastPair[] => [
          [family, surface],
          [label, surface],
          [flatLabel, surface, [family, 0.2]],
        ]),
      ]
    }),
  ]
}

function resolveTokenColor(
  tokens: Readonly<Record<string, string>>,
  name: string,
  visited = new Set<string>(),
): RgbaColor {
  const raw = tokens[name]
  if (!raw) throw new Error(`Missing token for contrast audit: ${name}`)
  const ref = /^var\(\s*--um-([\w-]+)\s*\)$/.exec(raw)?.[1]
  if (ref) {
    if (visited.has(name)) throw new Error(`Circular token reference: ${name}`)
    visited.add(name)
    return resolveTokenColor(tokens, ref, visited)
  }
  const color = parseColor(raw)
  if (!color || color.alpha < 1) throw new Error(`Non-opaque token color for ${name}: ${raw}`)
  return color
}

/** Audit every pair of `auditedContrastPairs` that the light and dark token maps have. */
export function auditThemeContrast(
  tokens: { readonly light: Readonly<Record<string, string>>; readonly dark: Readonly<Record<string, string>> },
  minContrast = 4.5,
): ThemeContrastAudit {
  const results: Record<'light' | 'dark', ContrastPairResult[]> = { light: [], dark: [] }
  const failures: ContrastPairResult[] = []
  const pairs = auditedContrastPairs()
  let minRatio = Number.POSITIVE_INFINITY

  for (const scheme of ['light', 'dark'] as const) {
    const map = tokens[scheme]
    for (const [foregroundToken, surfaceToken, tint] of pairs) {
      if (![foregroundToken, surfaceToken, tint?.[0] ?? surfaceToken].every(name => Object.hasOwn(map, name))) continue
      const foreground = resolveTokenColor(map, foregroundToken)
      const surface = resolveTokenColor(map, surfaceToken)
      const background = tint ? tintOver(resolveTokenColor(map, tint[0]), surface, tint[1]) : surface
      const backgroundToken = tint ? `${tint[0]} ${tint[1] * 100}% on ${surfaceToken}` : surfaceToken
      const ratio = colorContrastRatio(foreground, background)
      if (ratio < minRatio) minRatio = ratio
      const entry: ContrastPairResult = {
        scheme,
        foregroundToken,
        backgroundToken,
        foreground: formatColor(foreground),
        background: formatColor(background),
        ratio,
        passes: ratio >= minContrast,
      }
      results[scheme].push(entry)
      if (!entry.passes) failures.push(entry)
    }
  }

  return {
    // A theme with none of these tokens was not checked, so it did not pass.
    passes: failures.length === 0 && results.light.length + results.dark.length > 0,
    minContrast,
    minRatio: Number.isFinite(minRatio) ? minRatio : 0,
    light: results.light,
    dark: results.dark,
    failures,
  }
}

/**
 * Generate a complete light and dark umstack theme from a single brand color,
 * automatically adjusting colors so every text/background pair and the focus ring
 * meet WCAG AA contrast (default 4.5:1) in both modes. A very light brand color becomes darker
 * as `primary` on a light page, and a very dark one lighter on a dark page; `brand` keeps the original.
 */
export function generateThemeFromBrand(brandColor: string, options: BrandThemeOptions = {}): GeneratedTheme {
  const parsed = parseColor(brandColor)
  if (!parsed || parsed.alpha < 1) {
    throw new Error(`Invalid opaque brand color: ${brandColor}`)
  }
  const harmony = options.harmony ?? 'analogous'
  const minContrast = options.minContrast ?? 4.5
  const brandHsl = rgbToHsl(parsed)
  const light = buildScheme(brandHsl, harmony, 'light', minContrast)
  const dark = buildScheme(brandHsl, harmony, 'dark', minContrast)
  const audit = auditThemeContrast({ light, dark }, minContrast)
  return {
    brand: formatColor(parsed),
    harmony,
    light,
    dark,
    audit,
  }
}

/** Render a generated theme as drop-in CSS for light and dark modes. */
export function formatGeneratedThemeCss(
  theme: Pick<GeneratedTheme, 'light' | 'dark'>,
  options: { scopeSelector?: string } = {},
): string {
  const scope = options.scopeSelector?.trim()
  const selectors = scope ? themeScopeSelectors(scope.includes(',') ? `:is(${scope})` : scope) : undefined
  const lightSelector = selectors?.light ?? ':root:not([data-theme="dark"], .dark),\n[data-theme="light"],\n.light'
  const darkSelector = selectors?.dark ?? '[data-theme="dark"],\n.dark'
  const formatDecls = (map: Readonly<Record<string, string>>) =>
    Object.entries(map).map(([name, value]) => `  --um-${name}: ${value};`).join('\n')
  return `${lightSelector} {\n${formatDecls(theme.light)}\n}\n\n${darkSelector} {\n${formatDecls(theme.dark)}\n}`
}

import { contrastRatio, deriveShade, normalizeHex, parseColor, toHex, type Rgb } from './theme-color'
import type { ThemeToken } from './theme-tokens'

export const schemes = ['light', 'dark'] as const
export type Scheme = (typeof schemes)[number]

/** WCAG 2 AA for normal-size text. */
export const minimumContrast = 4.5

/** Everything the page can change. Absent entries use core's value. */
export interface ThemeDraft {
  readonly colors: Readonly<Record<Scheme, Map<string, string>>>
  /** Numbers in the unit core uses for the token. */
  readonly sizes: Map<string, number>
  fonts: string[]
  /** Rebuild the 50–900 shades of a changed colour. */
  shades: boolean
}

/** A colour and the text drawn on it. */
export interface ColorPair {
  readonly name: string
  readonly text: string
  /** The shade outlined buttons use for their label, for the colours that have one. */
  readonly labelShade?: string
}

export interface SizeToken {
  readonly name: string
  readonly value: number
  readonly unit: 'px' | 'rem'
  readonly min: number
  readonly max: number
  readonly step: number
}

export interface SizeGroup {
  readonly prefix: SizePrefix
  readonly tokens: readonly SizeToken[]
}

export interface DecodedTheme {
  readonly draft: ThemeDraft
  /** Entries that were not a known setting with a valid value, and were left out. */
  readonly ignored: number
}

export interface ResolvedColors {
  /** Every property that differs from core. */
  readonly overrides: ReadonlyMap<string, string>
  /** The colour of a token, as `#rrggbb`. */
  readonly hex: (name: string) => string
  readonly contrast: (first: string, second: string) => number
}

export type SizePrefix = 'radius' | 'font-size' | 'line-height'

const sizeRanges: Record<SizePrefix, Pick<SizeToken, 'unit' | 'min' | 'max' | 'step'>> = {
  radius: { unit: 'px', min: 0, max: 32, step: 1 },
  'font-size': { unit: 'rem', min: 0.5, max: 2, step: 0.0625 },
  'line-height': { unit: 'rem', min: 0.75, max: 3, step: 0.0625 },
}

/** `button.css` colours bordered, light and ghost labels with these shades. */
export const labelShadeSteps: Readonly<Record<string, string>> = {
  primary: '700', secondary: '700', success: '800', warning: '800', danger: '700',
}

const genericFonts = new Set(['serif', 'sans-serif', 'monospace', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded'])
const maxEncodedLength = 8000

/**
 * Read a comma-separated font list. Names are limited to letters, digits, spaces, `_` and `-`, so a
 * name can never close the CSS string it is written into. Returns null when any name is not allowed.
 */
export function parseFonts(value: string): string[] | null {
  if (!value.trim()) return []
  const names = value.split(',').map(name => name.trim().replace(/^(["'])(.*)\1$/, '$2').replace(/ +/g, ' '))
  const valid = names.length <= 8 && names.every(name => /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,59}$/u.test(name))
  return valid ? names : null
}

export function createDraft(): ThemeDraft {
  return { colors: { light: new Map(), dark: new Map() }, sizes: new Map(), fonts: [], shades: true }
}

export function isDefaultDraft(draft: ThemeDraft): boolean {
  return draft.colors.light.size + draft.colors.dark.size + draft.sizes.size + draft.fonts.length === 0
}

export class ThemeModel {
  readonly pairs: readonly ColorPair[]
  readonly sizeGroups: readonly SizeGroup[]
  private readonly defaults: Readonly<Record<Scheme, ReadonlyMap<string, string>>>
  private readonly editableColors: ReadonlySet<string>
  private readonly sizeTokens: ReadonlyMap<string, SizeToken>

  constructor(tokens: readonly ThemeToken[]) {
    this.defaults = {
      light: new Map(tokens.map(token => [token.name, token.light])),
      dark: new Map(tokens.map(token => [token.name, token.dark])),
    }

    // Core pairs every fill with `<name>-foreground`; only the page itself uses the bare `foreground`.
    const names = new Set(tokens.map(token => token.name))
    this.pairs = [
      { name: 'background', text: 'foreground' },
      ...tokens.filter(token => names.has(`${token.name}-foreground`)).map(({ name }) => {
        const step = labelShadeSteps[name]
        return { name, text: `${name}-foreground`, ...(step ? { labelShade: `${name}-${step}` } : {}) }
      }),
    ]
    this.editableColors = new Set(this.pairs.flatMap(pair => [pair.name, pair.text]))

    this.sizeGroups = (Object.keys(sizeRanges) as SizePrefix[]).map(prefix => {
      const range = sizeRanges[prefix]
      return {
        prefix,
        // `radius-none` (0) and `radius-full` (9999px) are fixed shapes: no unit, or outside the range.
        tokens: tokens.flatMap(({ name, light }): SizeToken[] => {
          const size = /^([\d.]+)(px|rem)$/.exec(light)
          const value = Number(size?.[1])
          return name.startsWith(`${prefix}-`) && size?.[2] === range.unit && value <= range.max
            ? [{ name, value, ...range }] : []
        }),
      }
    })
    this.sizeTokens = new Map(this.sizeGroups.flatMap(group => group.tokens.map(token => [token.name, token])))
  }

  /** Set a colour. Returns false, changing nothing, for an unknown token or a value that is not hex. */
  setColor(draft: ThemeDraft, scheme: Scheme, name: string, value: string): boolean {
    const hex = normalizeHex(value)
    if (!hex || !this.editableColors.has(name)) return false
    const initial = parseColor(this.defaults[scheme].get(name) ?? '')
    if (initial && toHex(initial) === hex) draft.colors[scheme].delete(name)
    else draft.colors[scheme].set(name, hex)
    return true
  }

  setSize(draft: ThemeDraft, name: string, value: number): boolean {
    const token = this.sizeTokens.get(name)
    if (!token || !(value >= token.min && value <= token.max)) return false
    if (value === token.value) draft.sizes.delete(name)
    else draft.sizes.set(name, value)
    return true
  }

  /** Every property that differs from core in one scheme, including rebuilt shades. */
  colorOverrides(draft: ThemeDraft, scheme: Scheme): Map<string, string> {
    const chosen = draft.colors[scheme]
    const overrides = new Map<string, string>()
    // Walk core's order, not the order of editing, so the same theme always gives the same CSS.
    for (const [name, initial] of this.defaults[scheme]) {
      const own = chosen.get(name)
      if (own) {
        overrides.set(name, own)
        continue
      }
      const family = draft.shades ? /^(.+)-\d+$/.exec(name)?.[1] : undefined
      const base = family && chosen.get(family)
      if (!base) continue
      const shade = toHex(deriveShade(
        this.requireColor(base), this.requireColor(this.defaults[scheme].get(family)!), this.requireColor(initial),
      ))
      if (shade !== toHex(this.requireColor(initial))) overrides.set(name, shade)
    }
    // A token such as `danger-solid` points at a shade; drop a choice that shade already gives.
    for (const [name, value] of chosen) {
      const target = /^var\(--um-([\w-]+)\)$/.exec(this.defaults[scheme].get(name) ?? '')?.[1]
      if (target && toHex(this.lookup(overrides, scheme, target)) === value) overrides.delete(name)
    }
    return overrides
  }

  /** The colours components get in one scheme once the draft is applied. */
  resolve(draft: ThemeDraft, scheme: Scheme): ResolvedColors {
    const overrides = this.colorOverrides(draft, scheme)
    const color = (name: string) => this.lookup(overrides, scheme, name)
    return {
      overrides,
      hex: name => toHex(color(name)),
      contrast: (first, second) => contrastRatio(color(first), color(second)),
    }
  }

  /** Size and font properties, which are the same in both schemes. */
  sharedOverrides(draft: ThemeDraft): Map<string, string> {
    const overrides = new Map<string, string>()
    for (const [name, token] of this.sizeTokens) {
      const value = draft.sizes.get(name)
      if (value !== undefined) overrides.set(name, `${value}${token.unit}`)
    }
    // Quoting also stops names such as `inherit` from acting as CSS keywords.
    if (draft.fonts.length) {
      overrides.set('font-sans', draft.fonts.map(name => genericFonts.has(name) ? name : `"${name}"`).join(', '))
    }
    return overrides
  }

  /** CSS to paste into an app, or an empty string when nothing differs from core. */
  toCss(draft: ThemeDraft): string {
    const shared = this.sharedOverrides(draft)
    const light = this.colorOverrides(draft, 'light')
    const dark = this.colorOverrides(draft, 'dark')
    for (const [name, value] of light) {
      if (dark.get(name) !== value) continue
      shared.set(name, value)
      light.delete(name)
      dark.delete(name)
    }

    const blocks = [
      block(':root,\n[data-theme],\n.light,\n.dark', shared),
      // A plain :root here would also win over core's dark values when the root element is dark.
      block(':root:not([data-theme="dark"], .dark),\n[data-theme="light"],\n.light', light),
      block('[data-theme="dark"],\n.dark', dark),
    ]
    if (draft.fonts.length) {
      blocks.push('@layer base {\n  :where(html) { font-family: var(--um-font-sans); }\n'
        + '  :where(button, input, select, textarea) { font-family: inherit; }\n}')
    }
    return blocks.filter(Boolean).join('\n\n')
  }

  /** Text for the page address and storage. Empty for the default theme. */
  encode(draft: ThemeDraft): string {
    if (isDefaultDraft(draft)) return ''
    const params = new URLSearchParams()
    for (const scheme of schemes) {
      for (const [name, value] of draft.colors[scheme]) params.set(`${scheme}.${name}`, value.slice(1))
    }
    for (const [name, value] of draft.sizes) params.set(name, String(value))
    if (draft.fonts.length) params.set('font', draft.fonts.join(','))
    if (!draft.shades) params.set('shades', 'off')
    return params.toString()
  }

  /** Read untrusted text from an address or storage. Only known settings with valid values are kept. */
  decode(encoded: string): DecodedTheme {
    const draft = createDraft()
    if (encoded.length > maxEncodedLength) return { draft, ignored: 1 }
    let ignored = 0
    for (const [key, value] of new URLSearchParams(encoded)) {
      if (!this.applyEntry(draft, key, value)) ignored++
    }
    return { draft, ignored }
  }

  private applyEntry(draft: ThemeDraft, key: string, value: string): boolean {
    if (key === 'shades') {
      if (value !== 'off') return false
      draft.shades = false
      return true
    }
    if (key === 'font') {
      const fonts = parseFonts(value)
      if (!fonts) return false
      draft.fonts = fonts
      return true
    }
    const color = /^(light|dark)\.(.+)$/.exec(key)
    if (color) return this.setColor(draft, color[1] as Scheme, color[2]!, value)
    return /^\d{1,2}(\.\d{1,4})?$/.test(value) && this.setSize(draft, key, Number(value))
  }

  private lookup(overrides: ReadonlyMap<string, string>, scheme: Scheme, name: string): Rgb {
    const value = overrides.get(name) ?? this.defaults[scheme].get(name) ?? ''
    const target = /^var\(--um-([\w-]+)\)$/.exec(value)?.[1]
    return target ? this.lookup(overrides, scheme, target) : this.requireColor(value)
  }

  private requireColor(value: string): Rgb {
    const color = parseColor(value)
    if (!color) throw new Error(`Not an opaque theme colour: ${value}`)
    return color
  }
}

function block(selector: string, overrides: ReadonlyMap<string, string>): string {
  if (!overrides.size) return ''
  return `${selector} {\n${[...overrides].map(([name, value]) => `  --um-${name}: ${value};`).join('\n')}\n}`
}

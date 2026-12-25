import { formatColor, parseColor, type RgbaColor } from './color.js'

export type FigmaScheme = 'light' | 'dark'

export interface FigmaImportIssue {
  readonly severity: 'error' | 'warning'
  readonly scheme: FigmaScheme | 'both'
  readonly token: string
  readonly message: string
}

export interface FigmaTokenDiff {
  readonly scheme: FigmaScheme
  readonly token: string
  readonly cssProperty: `--um-${string}`
  readonly previousValue: string
  readonly nextValue: string
  readonly type: 'color' | 'dimension' | 'duration' | 'number'
}

export interface FigmaImportPreview {
  readonly valid: boolean
  readonly changes: readonly FigmaTokenDiff[]
  readonly unchangedCount: number
  readonly errors: readonly FigmaImportIssue[]
  readonly warnings: readonly FigmaImportIssue[]
  readonly lightOverrides: Readonly<Record<string, string>>
  readonly darkOverrides: Readonly<Record<string, string>>
  readonly cssOverrides: string
  readonly updatedThemeCss: string
}

interface ParsedModeTokens {
  readonly light: Map<string, string>
  readonly dark: Map<string, string>
}

const ROOT_FONT_SIZE = 16
const round = (value: number, digits = 4) => Number(value.toFixed(digits))

function rgbToHslCss({ red, green, blue, alpha }: RgbaColor): string {
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const delta = max - min
  let h = 0
  let s = 0
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / delta) % 6
    else if (max === g) h = (b - r) / delta + 2
    else h = (r - g) / delta + 4
    h = ((h * 60) + 360) % 360
  }
  const base = `${round(h, 2)} ${round(s * 100, 2)}% ${round(l * 100, 2)}%`
  return alpha < 1 ? `hsl(${base} / ${round(alpha, 3)})` : `hsl(${base})`
}

/** Parse light and dark `--um-*` token maps from `theme.css` source text. */
export function parseThemeCssTokens(css: string): ParsedModeTokens {
  const light = new Map<string, string>()
  const dark = new Map<string, string>()
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const [, selector = '', body = ''] of stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const isLight = selector.includes('[data-theme="light"]')
    const isDark = selector.includes('[data-theme="dark"]')
    if (!isLight && !isDark) continue
    const target = isLight ? light : dark
    for (const [, name, value] of body.matchAll(/--um-([\w-]+)\s*:\s*([^;]+)/g)) {
      if (name && value) target.set(name, value.trim())
    }
  }
  return { light, dark }
}

type FigmaTokenType = FigmaTokenDiff['type']

/** The kind of value that theme.css has now, also behind a reference to another token. */
function currentTokenType(tokens: ReadonlyMap<string, string>, name: string, steps = 0): FigmaTokenType | undefined {
  const value = tokens.get(name)
  if (value === undefined || steps > tokens.size) return undefined
  const target = /^var\(\s*--um-([\w-]+)\s*\)$/.exec(value)?.[1]
  if (target) return currentTokenType(tokens, target, steps + 1)
  if (parseColor(value)) return 'color'
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:px|rem)$/.test(value) || (value === '0' && !name.startsWith('opacity-'))) return 'dimension'
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)m?s$/.test(value)) return 'duration'
  return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value) ? 'number' : undefined
}

/** Figma keeps lengths and times as plain numbers, in pixels and in seconds, and can export them that way. */
function withThemeUnit(entry: { type: string; value: unknown; groupPath: string }, themeType: FigmaTokenType | undefined) {
  if (entry.type !== 'number' || typeof entry.value !== 'number') return entry
  if (themeType === 'dimension') return { ...entry, type: 'dimension', value: { value: entry.value, unit: 'px' } }
  if (themeType === 'duration') return { ...entry, type: 'duration', value: { value: entry.value, unit: 's' } }
  return entry
}

interface RawFigmaToken {
  readonly $type?: unknown
  readonly $value?: unknown
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function flattenFigmaTokens(
  document: unknown,
  scheme: FigmaScheme,
  errors: FigmaImportIssue[],
): Map<string, { type: string; value: unknown; groupPath: string }> {
  const result = new Map<string, { type: string; value: unknown; groupPath: string }>()
  if (!isObject(document)) {
    errors.push({ severity: 'error', scheme, token: '', message: 'This is not a Figma token file. Export the tokens from Figma again.' })
    return result
  }
  for (const [groupName, groupBody] of Object.entries(document)) {
    if (groupName.startsWith('$')) continue
    if (!isObject(groupBody)) {
      errors.push({ severity: 'error', scheme, token: groupName, message: `Group "${groupName}" holds no tokens. Export the tokens from Figma again.` })
      continue
    }
    for (const [tokenName, entry] of Object.entries(groupBody)) {
      if (tokenName.startsWith('$')) continue
      if (!isObject(entry)) {
        errors.push({ severity: 'error', scheme, token: `${groupName}.${tokenName}`, message: 'This token has no type and value. Export the tokens from Figma again.' })
        continue
      }
      const raw = entry as RawFigmaToken
      const type = typeof raw.$type === 'string' ? raw.$type : groupName
      result.set(tokenName, { type, value: raw.$value, groupPath: `${groupName}.${tokenName}` })
    }
  }
  return result
}

function convertFigmaValue(
  name: string,
  entry: { type: string; value: unknown; groupPath: string },
  currentValue: string | undefined,
  allTokens: Map<string, { type: string; value: unknown; groupPath: string }>,
  scheme: FigmaScheme,
  errors: FigmaImportIssue[],
  visited = new Set<string>(),
): { cssValue: string; type: 'color' | 'dimension' | 'duration' | 'number' } | null {
  const { type, value } = entry

  // Alias `{group.token-name}`
  if (typeof value === 'string') {
    const alias = /^\{([\w-]+)\.([\w-]+)\}$/.exec(value.trim())
    if (alias) {
      const targetName = alias[2]!
      if (visited.has(name)) {
        errors.push({ severity: 'error', scheme, token: name, message: `The link "${value}" leads back to this token. Link it to another token.` })
        return null
      }
      const target = allTokens.get(targetName)
      if (!target) {
        errors.push({ severity: 'error', scheme, token: name, message: `The link "${value}" leads to a token that is not in the file. Add that token or choose another one.` })
        return null
      }
      if (target.type !== type) {
        errors.push({ severity: 'error', scheme, token: name, message: `The link "${value}" leads to a ${target.type}. Choose a token of the type ${type}.` })
        return null
      }
      visited.add(name)
      const resolved = convertFigmaValue(targetName, target, undefined, allTokens, scheme, errors, visited)
      if (!resolved) return null
      return { cssValue: `var(--um-${targetName})`, type: resolved.type }
    }
  }

  if (type === 'color') {
    let parsed: RgbaColor | undefined
    if (typeof value === 'string') {
      parsed = parseColor(value)
    } else if (isObject(value)) {
      const alpha = value.alpha === undefined ? 1 : Number(value.alpha)
      if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) {
        errors.push({ severity: 'error', scheme, token: name, message: 'Use a number from 0 to 1 for the alpha of the color.' })
        return null
      }
      if (Array.isArray(value.components) && value.components.length === 3) {
        const nums = value.components.map(Number)
        if (nums.some(n => !Number.isFinite(n) || n < 0 || n > 1)) {
          errors.push({ severity: 'error', scheme, token: name, message: 'Use three numbers from 0 to 1 for the color.' })
          return null
        }
        parsed = {
          red: Math.round(nums[0]! * 255),
          green: Math.round(nums[1]! * 255),
          blue: Math.round(nums[2]! * 255),
          alpha,
        }
      } else if (typeof value.hex === 'string') {
        const fromHex = parseColor(value.hex)
        if (fromHex) parsed = { ...fromHex, alpha }
      }
    }
    if (!parsed) {
      errors.push({ severity: 'error', scheme, token: name, message: 'This is not a color. Use a hex value such as #006fee.' })
      return null
    }
    // Preserve hex format for hex-native tokens (--um-white, --um-black), otherwise core HSL syntax.
    const useHex = currentValue !== undefined && /^#[\da-f]{3,6}$/i.test(currentValue) && parsed.alpha === 1
    return { cssValue: useHex ? formatColor(parsed) : rgbToHslCss(parsed), type: 'color' }
  }

  if (type === 'dimension') {
    if (!isObject(value) || typeof value.value !== 'number' || !Number.isFinite(value.value) || value.value < 0) {
      errors.push({ severity: 'error', scheme, token: name, message: 'Use a size of 0 or more.' })
      return null
    }
    const unit = value.unit === 'rem' ? 'rem' : value.unit === 'px' ? 'px' : null
    if (!unit) {
      errors.push({ severity: 'error', scheme, token: name, message: `The unit "${String(value.unit)}" is not supported. Use px or rem.` })
      return null
    }
    if (value.value === 0 && currentValue === '0') {
      return { cssValue: '0', type: 'dimension' }
    }
    const preferRem = currentValue?.endsWith('rem')
    if (preferRem) {
      const rem = unit === 'rem' ? value.value : round(value.value / ROOT_FONT_SIZE, 4)
      return { cssValue: `${rem}rem`, type: 'dimension' }
    }
    const px = unit === 'px' ? round(value.value, 4) : round(value.value * ROOT_FONT_SIZE, 4)
    return { cssValue: `${px}px`, type: 'dimension' }
  }

  if (type === 'duration') {
    if (!isObject(value) || typeof value.value !== 'number' || !Number.isFinite(value.value) || value.value < 0) {
      errors.push({ severity: 'error', scheme, token: name, message: 'Use a time of 0 or more.' })
      return null
    }
    const unit = value.unit === 's' ? 's' : value.unit === 'ms' ? 'ms' : null
    if (!unit) {
      errors.push({ severity: 'error', scheme, token: name, message: `The unit "${String(value.unit)}" is not supported. Use ms or s.` })
      return null
    }
    const ms = unit === 's' ? round(value.value * 1000, 2) : round(value.value, 2)
    return { cssValue: `${ms}ms`, type: 'duration' }
  }

  if (type === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      errors.push({ severity: 'error', scheme, token: name, message: 'Use a number.' })
      return null
    }
    if (name.startsWith('opacity-')) {
      if (value < 0 || value > 100) {
        errors.push({ severity: 'error', scheme, token: name, message: 'Use a number from 0 to 100 for the opacity.' })
        return null
      }
      const ratio = round(value / 100, 4)
      return { cssValue: String(ratio).replace(/^0\./, '.'), type: 'number' }
    }
    return { cssValue: String(round(value, 4)), type: 'number' }
  }

  errors.push({ severity: 'error', scheme, token: name, message: `The type "${type}" is not supported. Use color, dimension, duration or number.` })
  return null
}

function valuesEquivalent(type: 'color' | 'dimension' | 'duration' | 'number', current: string, next: string): boolean {
  if (current === next) return true
  if (type === 'color') {
    const a = parseColor(current)
    const b = parseColor(next)
    if (!a || !b) return false
    return (
      Math.abs(a.red - b.red) <= 1 &&
      Math.abs(a.green - b.green) <= 1 &&
      Math.abs(a.blue - b.blue) <= 1 &&
      Math.abs(a.alpha - b.alpha) <= 0.005
    )
  }
  if (type === 'dimension') {
    const toPx = (raw: string) => {
      if (raw === '0') return 0
      const m = /^([+-]?\d+(?:\.\d+)?)(px|rem)$/.exec(raw)
      if (!m) return Number.NaN
      return Number(m[1]) * (m[2] === 'rem' ? ROOT_FONT_SIZE : 1)
    }
    return Math.abs(toPx(current) - toPx(next)) <= 0.01
  }
  if (type === 'duration') {
    const toMs = (raw: string) => {
      const m = /^([+-]?\d+(?:\.\d+)?)(ms|s)$/.exec(raw)
      if (!m) return Number.NaN
      return Number(m[1]) * (m[2] === 's' ? 1000 : 1)
    }
    return Math.abs(toMs(current) - toMs(next)) <= 0.1
  }
  return Math.abs(Number(current) - Number(next)) <= 0.0005
}

function applyChangesToThemeCss(
  themeCss: string,
  changes: readonly FigmaTokenDiff[],
): string {
  if (changes.length === 0) return themeCss
  const byScheme: Record<FigmaScheme, Map<string, string>> = {
    light: new Map(),
    dark: new Map(),
  }
  for (const change of changes) {
    byScheme[change.scheme].set(change.token, change.nextValue)
  }

  const darkMarker = ':where([data-theme="dark"], .dark)'
  const splitIndex = themeCss.indexOf(darkMarker)
  if (splitIndex === -1) return themeCss

  const rewriteBlock = (segment: string, map: Map<string, string>) => {
    if (map.size === 0) return segment
    return segment.replace(/(--um-([\w-]+)\s*:\s*)([^;]+)(;)/g, (full, prefix: string, name: string, _val: string, semi: string) => {
      const replacement = map.get(name)
      return replacement === undefined ? full : `${prefix}${replacement}${semi}`
    })
  }

  const lightPart = rewriteBlock(themeCss.slice(0, splitIndex), byScheme.light)
  const darkPart = rewriteBlock(themeCss.slice(splitIndex), byScheme.dark)
  return lightPart + darkPart
}

/**
 * Validate imported Figma Design Token JSON files (`light` and/or `dark`) against `theme.css`,
 * returning a structured diff preview, validation issues, drop-in CSS overrides, and updated `theme.css`.
 */
export function previewFigmaTokenImport(
  currentThemeCss: string,
  files: { readonly light?: unknown; readonly dark?: unknown },
): FigmaImportPreview {
  const current = parseThemeCssTokens(currentThemeCss)
  const errors: FigmaImportIssue[] = []
  const warnings: FigmaImportIssue[] = []
  const changes: FigmaTokenDiff[] = []
  const lightOverrides: Record<string, string> = {}
  const darkOverrides: Record<string, string> = {}
  let unchangedCount = 0

  if (files.light === undefined && files.dark === undefined) {
    errors.push({ severity: 'error', scheme: 'both', token: '', message: 'Provide at least one Figma token file (light or dark).' })
  }

  const parsedByScheme: Partial<Record<FigmaScheme, Map<string, { type: string; value: unknown; groupPath: string }>>> = {}
  for (const scheme of ['light', 'dark'] as const) {
    if (files[scheme] === undefined) continue
    const flat = flattenFigmaTokens(files[scheme], scheme, errors)
    parsedByScheme[scheme] = flat
  }

  // Check type consistency when both modes are provided
  if (parsedByScheme.light && parsedByScheme.dark) {
    for (const [name, lightToken] of parsedByScheme.light) {
      const darkToken = parsedByScheme.dark.get(name)
      if (darkToken && darkToken.type !== lightToken.type) {
        errors.push({
          severity: 'error',
          scheme: 'both',
          token: name,
          message: `Light uses $type "${lightToken.type}" while dark uses "${darkToken.type}".`,
        })
      }
    }
  }

  for (const scheme of ['light', 'dark'] as const) {
    const flat = parsedByScheme[scheme]
    if (!flat) continue
    const currentMode = current[scheme]
    const targetOverrides = scheme === 'light' ? lightOverrides : darkOverrides

    for (const [name, entry] of flat) {
      const existing = currentMode.get(name)
      if (existing === undefined) {
        warnings.push({
          severity: 'warning',
          scheme,
          token: name,
          message: `Token "--um-${name}" does not exist in theme.css and was skipped.`,
        })
        continue
      }
      const themeType = currentTokenType(currentMode, name)
      const converted = convertFigmaValue(name, withThemeUnit(entry, themeType), existing, flat, scheme, errors)
      if (!converted) continue
      if (converted.type !== themeType) {
        errors.push({ severity: 'error', scheme, token: name, message: `Figma has a ${converted.type}, but theme.css has a ${themeType ?? 'value that is not imported'}.` })
        continue
      }
      const target = /^var\(--um-([\w-]+)\)$/.exec(converted.cssValue)?.[1]
      if (target !== undefined && !currentMode.has(target)) {
        errors.push({ severity: 'error', scheme, token: name, message: `Links to "${target}", which does not exist in theme.css.` })
        continue
      }
      if (valuesEquivalent(converted.type, existing, converted.cssValue)) {
        unchangedCount++
        continue
      }
      targetOverrides[name] = converted.cssValue
      changes.push({
        scheme,
        token: name,
        cssProperty: `--um-${name}`,
        previousValue: existing,
        nextValue: converted.cssValue,
        type: converted.type,
      })
    }
  }

  const lightDecls = Object.entries(lightOverrides).map(([k, v]) => `  --um-${k}: ${v};`).join('\n')
  const darkDecls = Object.entries(darkOverrides).map(([k, v]) => `  --um-${k}: ${v};`).join('\n')
  const cssParts: string[] = []
  if (lightDecls) cssParts.push(`:root:not([data-theme="dark"], .dark),\n[data-theme="light"],\n.light {\n${lightDecls}\n}`)
  if (darkDecls) cssParts.push(`[data-theme="dark"],\n.dark {\n${darkDecls}\n}`)

  const valid = errors.length === 0
  return {
    valid,
    changes,
    unchangedCount,
    errors,
    warnings,
    lightOverrides,
    darkOverrides,
    cssOverrides: cssParts.join('\n\n'),
    updatedThemeCss: valid ? applyChangesToThemeCss(currentThemeCss, changes) : currentThemeCss,
  }
}

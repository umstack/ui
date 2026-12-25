import { parseColor } from './color.js'
import { isDensity, type Density } from './density.js'
import { isTextSize, type TextSize } from './text-size.js'

export interface RuntimeThemeInput {
  /** Optional tenant/customer identifier (letters, digits, hyphens, underscores). */
  readonly id?: string
  /** Light-mode `--um-*` token overrides (keys without the `--um-` prefix). */
  readonly light?: Readonly<Record<string, unknown>>
  /** Dark-mode `--um-*` token overrides (keys without the `--um-` prefix). */
  readonly dark?: Readonly<Record<string, unknown>>
  /** Mode-independent `--um-*` token overrides (radii, typography sizes, motion, etc.). */
  readonly shared?: Readonly<Record<string, unknown>>
  /** Optional safe font stack (array or comma-separated string). */
  readonly fontSans?: string | readonly string[]
  /** Optional tenant default density. */
  readonly density?: unknown
  /** Optional tenant default text size. */
  readonly textSize?: unknown
}

export interface RuntimeThemeError {
  readonly path: string
  readonly reason: string
}

export interface ValidatedRuntimeTheme {
  readonly id: string | undefined
  readonly light: Readonly<Record<string, string>>
  readonly dark: Readonly<Record<string, string>>
  readonly shared: Readonly<Record<string, string>>
  readonly fontSans: readonly string[]
  readonly density: Density | undefined
  readonly textSize: TextSize | undefined
}

export interface RuntimeThemeValidationResult {
  readonly valid: boolean
  readonly theme: ValidatedRuntimeTheme
  readonly errors: readonly RuntimeThemeError[]
}

const COLOR_FAMILIES = ['foreground', 'default', 'primary', 'secondary', 'success', 'warning', 'danger'] as const
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const

let cachedColorTokens: Set<string> | undefined
function getColorTokens(): Set<string> {
  if (!cachedColorTokens) {
    cachedColorTokens = new Set<string>([
      'background', 'foreground', 'divider', 'focus', 'overlay', 'white', 'black',
      'content1', 'content1-foreground', 'content2', 'content2-foreground',
      'content3', 'content3-foreground', 'content4', 'content4-foreground',
      'danger-solid', 'danger-solid-foreground', 'tabs-default-cursor',
      ...COLOR_FAMILIES.flatMap(family => [
        ...(family === 'foreground' ? [] : [family, `${family}-foreground`]),
        ...SHADES.map(shade => `${family}-${shade}`),
      ]),
      ...Array.from({ length: 8 }, (_, index) => `chart-${index + 1}`),
      ...Array.from({ length: 8 }, (_, index) => `chart-cvd-${index + 1}`),
    ])
  }
  return cachedColorTokens
}

const dimensionRanges: Readonly<Record<string, readonly [min: number, max: number, units: readonly ('px' | 'rem')[]]>> = {
  'radius-small': [0, 32, ['px', 'rem']],
  'radius-medium': [0, 32, ['px', 'rem']],
  'radius-large': [0, 48, ['px', 'rem']],
  'border-width-small': [0, 8, ['px']],
  'border-width-medium': [0, 8, ['px']],
  'border-width-large': [0, 12, ['px']],
  'divider-weight': [0, 8, ['px']],
  'font-size-tiny': [0.5, 2, ['rem', 'px']],
  'font-size-small': [0.5, 2.5, ['rem', 'px']],
  'font-size-medium': [0.625, 3, ['rem', 'px']],
  'font-size-large': [0.75, 3.5, ['rem', 'px']],
  'line-height-tiny': [0.75, 3, ['rem', 'px']],
  'line-height-small': [0.875, 3.5, ['rem', 'px']],
  'line-height-medium': [1, 4, ['rem', 'px']],
  'line-height-large': [1, 4.5, ['rem', 'px']],
}

const OPACITY_TOKENS = ['opacity-disabled', 'opacity-hover'] as const
const DURATION_TOKENS = [
  'transition-duration', 'duration-enter',
  'motion-instant', 'motion-fast', 'motion-normal', 'motion-moderate', 'motion-slow', 'motion-slower',
] as const
const GENERIC_FONTS = [
  'serif', 'sans-serif', 'monospace', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded',
] as const

const UNSAFE_CSS = /[;{}<>\\]|url\s*\(|expression\s*\(|@import/i
const SAFE_TENANT_ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/

function normalizeTokenName(raw: string): string {
  return raw.startsWith('--um-') ? raw.slice('--um-'.length) : raw
}

function validateFonts(input: string | readonly string[]): string[] | null {
  const parts = typeof input === 'string'
    ? (input.trim() ? input.split(',') : [])
    : [...input]
  if (parts.length > 8) return null
  const cleaned: string[] = []
  for (const part of parts) {
    if (typeof part !== 'string') return null
    const name = part.trim().replace(/^(["'])(.*)\1$/, '$2').replace(/ +/g, ' ')
    if (!/^[\p{L}\p{N}][\p{L}\p{N} _-]{0,59}$/u.test(name)) return null
    cleaned.push(name)
  }
  return cleaned
}

function formatFontStack(fonts: readonly string[]): string {
  return fonts.map(name => ((GENERIC_FONTS as readonly string[]).includes(name) ? name : `"${name}"`)).join(', ')
}

function validateTokenValue(name: string, rawValue: unknown): string | null {
  if (typeof rawValue !== 'string') return null
  const value = rawValue.trim()
  if (!value || value.length > 160 || UNSAFE_CSS.test(value)) return null

  const colors = getColorTokens()
  if (colors.has(name)) {
    const ref = /^var\(\s*--um-([\w-]+)\s*\)$/.exec(value)?.[1]
    if (ref && colors.has(ref)) return `var(--um-${ref})`
    const parsed = parseColor(value)
    if (!parsed) return null
    if (parsed.alpha < 1 && name !== 'divider' && name !== 'overlay') return null
    return value
  }

  const dimRange = dimensionRanges[name]
  if (dimRange) {
    const match = /^(\d+(?:\.\d{1,4})?)(px|rem)$/.exec(value)
    if (!match) return null
    const amount = Number(match[1])
    const unit = match[2] as 'px' | 'rem'
    const [min, max, allowedUnits] = dimRange
    if (!allowedUnits.includes(unit)) return null
    const asRem = unit === 'px' && allowedUnits[0] === 'rem' ? amount / 16 : amount
    const asPx = unit === 'rem' && allowedUnits[0] === 'px' ? amount * 16 : amount
    const checked = allowedUnits[0] === 'rem' ? asRem : asPx
    if (checked < min || checked > max) return null
    return `${amount}${unit}`
  }

  if ((OPACITY_TOKENS as readonly string[]).includes(name)) {
    const match = /^(0(?:\.\d+)?|1(?:\.0+)?|\.\d+)$/.exec(value)
    if (!match) return null
    const num = Number(match[1])
    if (num < 0 || num > 1) return null
    return String(num)
  }

  if ((DURATION_TOKENS as readonly string[]).includes(name)) {
    const match = /^(\d+(?:\.\d{1,3})?)(ms|s)$/.exec(value)
    if (!match) return null
    const ms = match[2] === 's' ? Number(match[1]) * 1000 : Number(match[1])
    if (ms < 0 || ms > 5000) return null
    return `${Number(match[1])}${match[2]}`
  }

  if (name === 'font-sans') {
    const parsed = validateFonts(value)
    return parsed && parsed.length > 0 ? formatFontStack(parsed) : null
  }

  return null
}

function validateSection(
  source: unknown,
  sectionName: string,
  errors: RuntimeThemeError[],
): Record<string, string> {
  const out: Record<string, string> = {}
  if (source === undefined || source === null) return out
  if (typeof source !== 'object' || Array.isArray(source)) {
    errors.push({ path: sectionName, reason: 'Expected an object of token overrides.' })
    return out
  }
  for (const [rawKey, rawVal] of Object.entries(source as Record<string, unknown>)) {
    if (rawKey === '__proto__' || rawKey === 'constructor' || rawKey === 'prototype') {
      errors.push({ path: `${sectionName}.${rawKey}`, reason: 'Forbidden property name.' })
      continue
    }
    const name = normalizeTokenName(rawKey)
    const validated = validateTokenValue(name, rawVal)
    if (validated === null) {
      errors.push({ path: `${sectionName}.${rawKey}`, reason: `Unknown token or invalid value for "${name}".` })
      continue
    }
    out[name] = validated
  }
  return out
}

/**
 * Validate untrusted per-customer theme data at runtime. Invalid keys or values are
 * dropped and reported in `errors`; the returned `theme` is always safe to apply or render.
 */
export function validateRuntimeTheme(input: unknown): RuntimeThemeValidationResult {
  const errors: RuntimeThemeError[] = []
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      valid: false,
      theme: { id: undefined, light: {}, dark: {}, shared: {}, fontSans: [], density: undefined, textSize: undefined },
      errors: [{ path: '', reason: 'Theme input must be a plain object.' }],
    }
  }
  const data = input as RuntimeThemeInput
  let id: string | undefined
  if (data.id !== undefined) {
    if (typeof data.id === 'string' && SAFE_TENANT_ID.test(data.id)) {
      id = data.id
    } else {
      errors.push({ path: 'id', reason: 'Tenant id must be 1–64 ASCII letters, digits, hyphens, or underscores.' })
    }
  }

  const light = validateSection(data.light, 'light', errors)
  const dark = validateSection(data.dark, 'dark', errors)
  const shared = validateSection(data.shared, 'shared', errors)

  let fontSans: string[] = []
  if (data.fontSans !== undefined) {
    const parsed = validateFonts(data.fontSans)
    if (!parsed) {
      errors.push({ path: 'fontSans', reason: 'Invalid font family list.' })
    } else {
      fontSans = parsed
      if (fontSans.length > 0) shared['font-sans'] = formatFontStack(fontSans)
    }
  }

  let density: Density | undefined
  if (data.density !== undefined) {
    if (isDensity(data.density)) density = data.density
    else errors.push({ path: 'density', reason: 'Density must be compact, default, or comfortable.' })
  }

  let textSize: TextSize | undefined
  if (data.textSize !== undefined) {
    if (isTextSize(data.textSize)) textSize = data.textSize
    else errors.push({ path: 'textSize', reason: 'Text size must be sm, md, lg, or xl.' })
  }

  return {
    valid: errors.length === 0,
    theme: { id, light, dark, shared, fontSans, density, textSize },
    errors,
  }
}

function isValidated(input: RuntimeThemeInput | ValidatedRuntimeTheme): input is ValidatedRuntimeTheme {
  return 'fontSans' in input && Array.isArray(input.fontSans)
}

function toValidated(input: RuntimeThemeInput | ValidatedRuntimeTheme): RuntimeThemeValidationResult {
  if (isValidated(input)) return { valid: true, theme: input, errors: [] }
  return validateRuntimeTheme(input)
}

function renderBlock(selector: string, map: Readonly<Record<string, string>>): string {
  const entries = Object.entries(map)
  if (!entries.length) return ''
  return `${selector} {\n${entries.map(([name, value]) => `  --um-${name}: ${value};`).join('\n')}\n}`
}

export interface RenderRuntimeThemeStyleOptions {
  /** Scope CSS rules to `[data-tenant="<id>"]` instead of `:root`. */
  scoped?: boolean
}

/**
 * Render a deterministic, SSR-ready CSS string for a customer theme (embed inside `<style>`
 * in server HTML so the very first paint uses the tenant's theme with zero flash).
 */
export function renderRuntimeThemeStyle(
  input: RuntimeThemeInput | ValidatedRuntimeTheme,
  options: RenderRuntimeThemeStyleOptions = {},
): string {
  const { theme } = toValidated(input)
  const prefix = options.scoped && theme.id ? `[data-tenant="${theme.id}"]` : ''
  const sharedSelector = prefix
    ? prefix
    : ':root,\n[data-theme],\n.light,\n.dark'
  const lightSelector = prefix
    ? `${prefix}:not([data-theme="dark"], .dark),\n${prefix}[data-theme="light"],\n${prefix}.light`
    : ':root:not([data-theme="dark"], .dark),\n[data-theme="light"],\n.light'
  const darkSelector = prefix
    ? `${prefix}[data-theme="dark"],\n${prefix}.dark`
    : '[data-theme="dark"],\n.dark'

  const blocks = [
    renderBlock(sharedSelector, theme.shared),
    renderBlock(lightSelector, theme.light),
    renderBlock(darkSelector, theme.dark),
  ]
  if (theme.fontSans.length > 0) {
    const target = prefix || ':where(html)'
    blocks.push(`${target} { font-family: var(--um-font-sans); }`)
  }
  return blocks.filter(Boolean).join('\n\n')
}

export interface RuntimeThemeScriptOptions {
  /** `localStorage` key where the client caches the last validated tenant theme JSON. */
  storageKey?: string
  /** DOM id of a `<script type="application/json">` tag rendered by the server. */
  payloadElementId?: string
}

/**
 * Tiny synchronous inline script for `<head>` that applies pre-validated `--um-*` tokens
 * before first paint (reads SSR JSON payload or `localStorage` cache) with zero flash.
 */
export function renderRuntimeThemeInitScript(options: RuntimeThemeScriptOptions = {}): string {
  const storageKey = options.storageKey ?? 'umstack.runtime-theme'
  const payloadId = options.payloadElementId ?? 'um-runtime-theme-data'
  if (!/^[\w.-]{1,120}$/.test(storageKey) || !/^[\w.-]{1,120}$/.test(payloadId)) {
    throw new Error('Invalid storageKey or payloadElementId.')
  }
  return `(function(){try{var el=document.getElementById(${JSON.stringify(payloadId)});var raw=el?el.textContent:localStorage.getItem(${JSON.stringify(storageKey)});if(!raw)return;var t=JSON.parse(raw);var r=document.documentElement;var dark=r.getAttribute("data-theme")==="dark"||r.classList.contains("dark");var apply=function(m){if(!m||typeof m!=="object")return;for(var k in m){if(/^--um-[a-z0-9-]+$/.test(k)&&typeof m[k]==="string"&&!/[;{}<>]/.test(m[k])){r.style.setProperty(k,m[k])}}};apply(t.shared);apply(dark?t.dark:t.light);if(t.density==="compact"||t.density==="comfortable")r.setAttribute("data-density",t.density);if(t.textSize==="sm"||t.textSize==="lg"||t.textSize==="xl")r.setAttribute("data-text-size",t.textSize)}catch(e){}})();`
}

/** Serialize a validated theme into the safe JSON payload consumed by `renderRuntimeThemeInitScript`. */
export function serializeRuntimeThemePayload(input: RuntimeThemeInput | ValidatedRuntimeTheme): string {
  const { theme } = toValidated(input)
  const prefixKeys = (map: Readonly<Record<string, string>>) =>
    Object.fromEntries(Object.entries(map).map(([k, v]) => [`--um-${k}`, v]))
  // Escape `<` so embedding inside `<script type="application/json">` can never break out.
  return JSON.stringify({
    id: theme.id,
    shared: prefixKeys(theme.shared),
    light: prefixKeys(theme.light),
    dark: prefixKeys(theme.dark),
    density: theme.density,
    textSize: theme.textSize,
  }).replaceAll('<', '\\u003c')
}

interface AppliedState {
  properties: string[]
  setDensity: boolean
  setTextSize: boolean
  setTenant: boolean
}

let appliedStates: WeakMap<HTMLElement, AppliedState> | undefined
function getAppliedStates(): WeakMap<HTMLElement, AppliedState> {
  return (appliedStates ??= new WeakMap())
}

export interface ApplyRuntimeThemeOptions {
  target?: HTMLElement | null
  /** Active color scheme when applying inline style properties (auto-detected from target/root if omitted). */
  scheme?: 'light' | 'dark'
}

export interface AppliedRuntimeThemeHandle {
  readonly theme: ValidatedRuntimeTheme
  readonly errors: readonly RuntimeThemeError[]
  readonly appliedProperties: readonly string[]
  dispose: () => void
}

function detectScheme(target: HTMLElement): 'light' | 'dark' {
  const scoped = target.closest('[data-theme], .dark, .light')
  if (scoped?.getAttribute('data-theme') === 'dark' || scoped?.classList.contains('dark')) return 'dark'
  return 'light'
}

/**
 * Apply a validated customer theme at runtime to `target` (default `document.documentElement`)
 * using `style.setProperty`, removing any stale tokens left by a previous customer theme.
 */
export function applyRuntimeTheme(
  input: RuntimeThemeInput | ValidatedRuntimeTheme,
  options: ApplyRuntimeThemeOptions = {},
): AppliedRuntimeThemeHandle {
  const { theme, errors } = toValidated(input)
  const target = options.target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!target) {
    return { theme, errors, appliedProperties: [], dispose: () => {} }
  }

  const scheme = options.scheme ?? detectScheme(target)
  const next = new Map<string, string>()
  for (const [k, v] of Object.entries(theme.shared)) next.set(`--um-${k}`, v)
  for (const [k, v] of Object.entries(scheme === 'dark' ? theme.dark : theme.light)) next.set(`--um-${k}`, v)

  const states = getAppliedStates()
  const prev = states.get(target)
  if (prev) {
    for (const prop of prev.properties) {
      if (!next.has(prop)) target.style.removeProperty(prop)
    }
    if (prev.setDensity && !theme.density) target.removeAttribute('data-density')
    if (prev.setTextSize && !theme.textSize) target.removeAttribute('data-text-size')
    if (prev.setTenant && !theme.id) target.removeAttribute('data-tenant')
  }

  const appliedProperties: string[] = []
  for (const [prop, val] of next) {
    target.style.setProperty(prop, val)
    appliedProperties.push(prop)
  }
  if (theme.density) {
    if (theme.density === 'default') target.removeAttribute('data-density')
    else target.setAttribute('data-density', theme.density)
  }
  if (theme.textSize) {
    if (theme.textSize === 'md') target.removeAttribute('data-text-size')
    else target.setAttribute('data-text-size', theme.textSize)
  }
  if (theme.id) target.setAttribute('data-tenant', theme.id)

  const state: AppliedState = {
    properties: appliedProperties,
    setDensity: Boolean(theme.density),
    setTextSize: Boolean(theme.textSize),
    setTenant: Boolean(theme.id),
  }
  states.set(target, state)

  return {
    theme,
    errors,
    appliedProperties,
    dispose() {
      const current = states.get(target)
      if (current !== state) return
      for (const prop of state.properties) target.style.removeProperty(prop)
      if (state.setDensity) target.removeAttribute('data-density')
      if (state.setTextSize) target.removeAttribute('data-text-size')
      if (state.setTenant) target.removeAttribute('data-tenant')
      states.delete(target)
    },
  }
}

export interface RuntimeThemeManager {
  getCurrent: () => ValidatedRuntimeTheme | null
  setTheme: (input: RuntimeThemeInput, scheme?: 'light' | 'dark') => RuntimeThemeValidationResult
  setScheme: (scheme: 'light' | 'dark') => void
  clear: () => void
  subscribe: (listener: (theme: ValidatedRuntimeTheme | null) => void) => () => void
}

/** Manage live switching between customer themes on a target element. */
export function createRuntimeThemeManager(options: { target?: HTMLElement | null; scheme?: 'light' | 'dark' } = {}): RuntimeThemeManager {
  let current: ValidatedRuntimeTheme | null = null
  let activeScheme = options.scheme
  let activeHandle: AppliedRuntimeThemeHandle | undefined
  const listeners = new Set<(theme: ValidatedRuntimeTheme | null) => void>()

  const notify = () => {
    for (const listener of listeners) listener(current)
  }

  return {
    getCurrent: () => current,
    setTheme(input, scheme) {
      if (scheme) activeScheme = scheme
      const result = validateRuntimeTheme(input)
      current = result.theme
      activeHandle = applyRuntimeTheme(result.theme, { target: options.target, scheme: activeScheme })
      notify()
      return result
    },
    setScheme(scheme) {
      activeScheme = scheme
      if (current) {
        activeHandle = applyRuntimeTheme(current, { target: options.target, scheme: activeScheme })
      }
    },
    clear() {
      activeHandle?.dispose()
      activeHandle = undefined
      current = null
      notify()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

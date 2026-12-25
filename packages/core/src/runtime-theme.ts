import { formatColor, parseColor } from './color.js'
import { isDensity, type Density } from './density.js'
import { isTextSize, type TextSize } from './text-size.js'
import { themeScopeSelectors } from './theme-scope.js'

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

function validateFonts(input: unknown): string[] | null {
  const parts: unknown = typeof input === 'string' ? (input.trim() ? input.split(',') : []) : input
  if (!Array.isArray(parts) || parts.length > 8) return null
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
    if (ref && ref !== name && colors.has(ref)) return `var(--um-${ref})`
    const parsed = parseColor(value)
    if (!parsed) return null
    if (parsed.alpha < 1 && name !== 'divider' && name !== 'overlay') return null
    // Written again from its channels: `parseColor` also reads forms that are not valid CSS, such as `0f766e`.
    return formatColor(parsed)
  }

  const dimRange = Object.hasOwn(dimensionRanges, name) ? dimensionRanges[name] : undefined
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
    errors.push({ path: sectionName, reason: 'This part holds no tokens. Use token names with their values.' })
    return out
  }
  for (const [rawKey, rawVal] of Object.entries(source as Record<string, unknown>)) {
    if (rawKey === '__proto__' || rawKey === 'constructor' || rawKey === 'prototype') {
      errors.push({ path: `${sectionName}.${rawKey}`, reason: 'This name is reserved. Use another name.' })
      continue
    }
    const name = normalizeTokenName(rawKey)
    const validated = validateTokenValue(name, rawVal)
    if (validated === null) {
      errors.push({ path: `${sectionName}.${rawKey}`, reason: `"${name}" is not a known token, or its value is not valid. Check the name and the value.` })
      continue
    }
    out[name] = validated
  }
  for (const name of Object.keys(out)) {
    if (!referencesItself(name, out)) continue
    errors.push({ path: `${sectionName}.${name}`, reason: `"${name}" leads back to itself. Use a value or another token.` })
    delete out[name]
  }
  return out
}

/** A circle of references would leave every token in it without a value. */
function referencesItself(name: string, tokens: Readonly<Record<string, string>>): boolean {
  let next = tokens[name]
  for (let step = 0; next !== undefined && step < 200; step++) {
    const target = /^var\(--um-([\w-]+)\)$/.exec(next)?.[1]
    if (target === undefined) return false
    if (target === name) return true
    next = tokens[target]
  }
  return false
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
      errors: [{ path: '', reason: 'This is not a theme. Use token names with their values.' }],
    }
  }
  const data = input as RuntimeThemeInput
  let id: string | undefined
  if (data.id !== undefined) {
    if (typeof data.id === 'string' && SAFE_TENANT_ID.test(data.id)) {
      id = data.id
    } else {
      errors.push({ path: 'id', reason: 'Use 1 to 64 Latin letters, digits, hyphens or underscores for the id.' })
    }
  }

  const light = validateSection(data.light, 'light', errors)
  const dark = validateSection(data.dark, 'dark', errors)
  const shared = validateSection(data.shared, 'shared', errors)

  let fontSans: string[] = []
  if (data.fontSans !== undefined) {
    const parsed = validateFonts(data.fontSans)
    if (!parsed) {
      errors.push({ path: 'fontSans', reason: 'The list of fonts is not valid. Use font names separated by commas.' })
    } else {
      fontSans = parsed
      if (fontSans.length > 0) shared['font-sans'] = formatFontStack(fontSans)
    }
  }

  let density: Density | undefined
  if (data.density !== undefined) {
    if (isDensity(data.density)) density = data.density
    else errors.push({ path: 'density', reason: 'Use compact, default or comfortable for the density.' })
  }

  let textSize: TextSize | undefined
  if (data.textSize !== undefined) {
    if (isTextSize(data.textSize)) textSize = data.textSize
    else errors.push({ path: 'textSize', reason: 'Use sm, md, lg or xl for the text size.' })
  }

  return {
    valid: errors.length === 0,
    theme: { id, light, dark, shared, fontSans, density, textSize },
    errors,
  }
}

function renderBlock(selector: string, map: Readonly<Record<string, string>>): string {
  const entries = Object.entries(map)
  if (!entries.length) return ''
  return `${selector} {\n${entries.map(([name, value]) => `  --um-${name}: ${value};`).join('\n')}\n}`
}

export interface RenderRuntimeThemeStyleOptions {
  /** Scope CSS rules to `[data-tenant="<id>"]` instead of `:root`. A theme without a valid `id` cannot be scoped. */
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
  const { theme } = validateRuntimeTheme(input)
  const scope = options.scoped && theme.id ? `[data-tenant="${theme.id}"]` : undefined
  const selectors = scope ? themeScopeSelectors(scope, '[data-tenant]') : {
    shared: ':root,\n[data-theme],\n.light,\n.dark',
    light: ':root:not([data-theme="dark"], .dark),\n[data-theme="light"],\n.light',
    dark: '[data-theme="dark"],\n.dark',
  }

  const blocks = [
    renderBlock(selectors.shared, theme.shared),
    renderBlock(selectors.light, theme.light),
    renderBlock(selectors.dark, theme.dark),
  ]
  if (theme.fontSans.length > 0) {
    const target = scope ?? ':where(html)'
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
 * Small inline script for `<head>` that applies the theme before the first paint, from the JSON that the
 * server rendered or from `localStorage`. A text size or density that is already on `<html>` stays: it is the
 * user's choice, and the customer's value is only a default. `applyRuntimeTheme` takes over from this script.
 */
export function renderRuntimeThemeInitScript(options: RuntimeThemeScriptOptions = {}): string {
  const storageKey = options.storageKey ?? 'umstack.runtime-theme'
  const payloadId = options.payloadElementId ?? 'um-runtime-theme-data'
  if (!/^[\w.-]{1,120}$/.test(storageKey) || !/^[\w.-]{1,120}$/.test(payloadId)) {
    throw new Error('Invalid storageKey or payloadElementId.')
  }
  // Values are hex colors, sizes, font names or var(--um-…), so nothing here needs a URL or another function.
  return `(function(){try{var e=document.getElementById(${JSON.stringify(payloadId)}),s=e?e.textContent:localStorage.getItem(${JSON.stringify(storageKey)});if(!s)return;`
    + `var t=JSON.parse(s),r=document.documentElement,p=[],d=r.getAttribute("data-theme")==="dark"||r.classList.contains("dark");`
    + `[t.shared,d?t.dark:t.light].forEach(function(m){for(var k in m){var v=m[k];if(/^--um-[a-z0-9-]+$/.test(k)&&typeof v==="string"&&!/[;:{}<>/\\\\]|\\((?!--um-)/.test(v)){r.style.setProperty(k,v);p.push(k)}}});`
    + `var i=typeof t.id==="string"&&/^[a-zA-Z0-9][\\w-]{0,63}$/.test(t.id);if(i)r.setAttribute("data-tenant",t.id);`
    + `[["density",t.density,/^(compact|comfortable)$/],["text-size",t.textSize,/^(sm|lg|xl)$/]].forEach(function(a){if(a[2].test(a[1])&&!r.hasAttribute("data-"+a[0])){r.setAttribute("data-"+a[0],a[1]);r.setAttribute("data-um-theme-"+a[0],"")}});`
    + `r.__umRuntimeTheme={properties:p,setTenant:i}`
    + `}catch(e){}})();`
}

/** Serialize a validated theme into the safe JSON payload consumed by `renderRuntimeThemeInitScript`. */
export function serializeRuntimeThemePayload(input: RuntimeThemeInput | ValidatedRuntimeTheme): string {
  const { theme } = validateRuntimeTheme(input)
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
  properties: readonly string[]
  setTenant: boolean
}

/** The init script runs before this module and leaves here what it set. */
type ThemedElement = HTMLElement & { __umRuntimeTheme?: AppliedState }

let appliedStates: WeakMap<HTMLElement, AppliedState> | undefined
function getAppliedStates(): WeakMap<HTMLElement, AppliedState> {
  return (appliedStates ??= new WeakMap())
}

function takeAppliedState(target: ThemedElement): AppliedState | undefined {
  const state = getAppliedStates().get(target) ?? target.__umRuntimeTheme
  delete target.__umRuntimeTheme
  return state
}

/**
 * The customer's density and text size are defaults. The marker says that the value on the element is
 * the theme's own; `applyDensity` and `applyTextSize` remove it when the user chooses one.
 */
function applyThemeDefault(target: HTMLElement, name: 'density' | 'text-size', value: string | undefined): void {
  const attribute = `data-${name}`
  const marker = `data-um-theme-${name}`
  const owned = target.hasAttribute(marker)
  if (target.hasAttribute(attribute) && !owned) return
  if (value !== undefined && value !== 'default' && value !== 'md') {
    target.setAttribute(attribute, value)
    target.setAttribute(marker, '')
  } else if (owned) {
    target.removeAttribute(attribute)
    target.removeAttribute(marker)
  }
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
 * Apply a customer theme at runtime to `target` (default `document.documentElement`) with
 * `style.setProperty`, after removing everything the previous customer theme left there.
 * The input is always validated. The customer's density and text size do not replace the user's own choice.
 */
export function applyRuntimeTheme(
  input: RuntimeThemeInput | ValidatedRuntimeTheme,
  options: ApplyRuntimeThemeOptions = {},
): AppliedRuntimeThemeHandle {
  const { theme, errors } = validateRuntimeTheme(input)
  const target = options.target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!target) {
    return { theme, errors, appliedProperties: [], dispose: () => {} }
  }

  const scheme = options.scheme ?? detectScheme(target)
  const next = new Map<string, string>()
  for (const [k, v] of Object.entries(theme.shared)) next.set(`--um-${k}`, v)
  for (const [k, v] of Object.entries(scheme === 'dark' ? theme.dark : theme.light)) next.set(`--um-${k}`, v)

  const states = getAppliedStates()
  const previous = takeAppliedState(target)
  for (const property of previous?.properties ?? []) {
    if (!next.has(property)) target.style.removeProperty(property)
  }
  for (const [property, value] of next) target.style.setProperty(property, value)
  if (theme.id) target.setAttribute('data-tenant', theme.id)
  else if (previous?.setTenant) target.removeAttribute('data-tenant')
  applyThemeDefault(target, 'density', theme.density)
  applyThemeDefault(target, 'text-size', theme.textSize)

  const state: AppliedState = { properties: [...next.keys()], setTenant: Boolean(theme.id) }
  states.set(target, state)

  return {
    theme,
    errors,
    appliedProperties: state.properties,
    dispose() {
      if (states.get(target) !== state) return
      for (const property of state.properties) target.style.removeProperty(property)
      if (state.setTenant) target.removeAttribute('data-tenant')
      applyThemeDefault(target, 'density', undefined)
      applyThemeDefault(target, 'text-size', undefined)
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

/**
 * Manage live switching between customer themes on a target element. Without a `scheme`, the colors
 * follow the light or dark theme of the page while a customer theme is active.
 */
export function createRuntimeThemeManager(options: { target?: HTMLElement | null; scheme?: 'light' | 'dark' } = {}): RuntimeThemeManager {
  let current: ValidatedRuntimeTheme | null = null
  let fixedScheme = options.scheme
  let appliedScheme: 'light' | 'dark' | undefined
  let handle: AppliedRuntimeThemeHandle | undefined
  let observer: MutationObserver | undefined
  const listeners = new Set<(theme: ValidatedRuntimeTheme | null) => void>()
  const getTarget = () => options.target ?? (typeof document === 'undefined' ? null : document.documentElement)

  const notify = () => {
    for (const listener of listeners) listener(current)
  }

  const stopFollowing = () => {
    observer?.disconnect()
    observer = undefined
  }

  const apply = () => {
    const target = getTarget()
    if (!current || !target) return
    appliedScheme = fixedScheme ?? detectScheme(target)
    handle = applyRuntimeTheme(current, { target, scheme: appliedScheme })
    if (fixedScheme) stopFollowing()
    else if (!observer && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        if (detectScheme(target) !== appliedScheme) apply()
      })
      for (let node: Element | null = target; node; node = node.parentElement) {
        observer.observe(node, { attributes: true, attributeFilter: ['class', 'data-theme'] })
      }
    }
  }

  return {
    getCurrent: () => current,
    setTheme(input, scheme) {
      if (scheme) fixedScheme = scheme
      const result = validateRuntimeTheme(input)
      current = result.theme
      apply()
      notify()
      return result
    },
    setScheme(scheme) {
      fixedScheme = scheme
      apply()
    },
    clear() {
      stopFollowing()
      handle?.dispose()
      handle = undefined
      current = null
      notify()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

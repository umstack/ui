export type BrowserFeatureId =
  | 'css-scope'
  | 'container-style-queries'
  | 'custom-highlights'
  | 'command-invoker'
  | 'open-pseudo'
  | 'toggle-event-source'
  | 'trusted-types'
  | 'scoped-element-registries'
  | 'base-select'
  | 'view-transition-types'

export interface BrowserFeatureEnv {
  readonly cssSupports?: (condition: string) => boolean
  readonly CSSScopeRule?: unknown
  readonly styleQueriesSupported?: boolean
  readonly cssHighlights?: unknown
  readonly Highlight?: unknown
  readonly htmlButtonPrototype?: object | null
  readonly toggleEventPrototype?: object | null
  readonly trustedTypes?: { createPolicy?: unknown } | null
  readonly CustomElementRegistry?: (new () => unknown) | unknown
  readonly document?: Document | null
  readonly matchMedia?: (query: string) => { readonly matches: boolean }
}

function defaultCssSupports(condition: string): boolean {
  try {
    return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports(condition)
  } catch {
    return false
  }
}

function cssSupports(condition: string, env?: BrowserFeatureEnv): boolean {
  try {
    return (env?.cssSupports ?? defaultCssSupports)(condition)
  } catch {
    return false
  }
}

export function supportsCssScope(env?: BrowserFeatureEnv): boolean {
  if (env && 'CSSScopeRule' in env) return typeof env.CSSScopeRule === 'function'
  return typeof (globalThis as { CSSScopeRule?: unknown }).CSSScopeRule === 'function'
}

const styleQueryCache = new WeakMap<Document, boolean>()

/**
 * Probes container style query support without inline styles.
 * Returns false during SSR or in environments without Constructable Stylesheets.
 */
export function supportsStyleQueries(env?: BrowserFeatureEnv): boolean {
  if (env?.styleQueriesSupported !== undefined) return env.styleQueriesSupported
  const doc = env && 'document' in env ? env.document : (typeof document !== 'undefined' ? document : null)
  if (!doc || !doc.body || typeof CSSStyleSheet !== 'function' || !('adoptedStyleSheets' in doc)) return false
  const cached = styleQueryCache.get(doc)
  if (cached !== undefined) return cached
  let supported = false
  let sheet: CSSStyleSheet | undefined
  let outer: HTMLDivElement | undefined
  try {
    sheet = new CSSStyleSheet()
    sheet.replaceSync(
      '.um-sq-probe-host{--um-sq-probe:1;position:fixed;inset:0;pointer-events:none;visibility:hidden}'
      + '@container style(--um-sq-probe: 1){.um-sq-probe-child{z-index:7319}}',
    )
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet]
    outer = doc.createElement('div')
    outer.className = 'um-sq-probe-host'
    const inner = doc.createElement('div')
    inner.className = 'um-sq-probe-child'
    outer.append(inner)
    doc.body.append(outer)
    const view = doc.defaultView ?? (typeof window !== 'undefined' ? window : null)
    supported = view?.getComputedStyle(inner).zIndex === '7319'
  } catch {
    supported = false
  } finally {
    outer?.remove()
    if (sheet) doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter(item => item !== sheet)
  }
  styleQueryCache.set(doc, supported)
  return supported
}

export function supportsCustomHighlights(env?: BrowserFeatureEnv): boolean {
  const highlights = env && 'cssHighlights' in env
    ? env.cssHighlights
    : (typeof CSS !== 'undefined' ? (CSS as { highlights?: unknown }).highlights : undefined)
  const HighlightCtor = env && 'Highlight' in env
    ? env.Highlight
    : (globalThis as { Highlight?: unknown }).Highlight
  return Boolean(highlights && typeof HighlightCtor === 'function')
}

export function supportsCommandInvoker(env?: BrowserFeatureEnv): boolean {
  const proto = env && 'htmlButtonPrototype' in env
    ? env.htmlButtonPrototype
    : (typeof HTMLButtonElement !== 'undefined' ? HTMLButtonElement.prototype : null)
  return Boolean(proto && 'commandForElement' in proto && 'command' in proto)
}

export function supportsOpenPseudo(env?: BrowserFeatureEnv): boolean {
  return cssSupports('selector(:open)', env)
}

export function supportsToggleEventSource(env?: BrowserFeatureEnv): boolean {
  const proto = env && 'toggleEventPrototype' in env
    ? env.toggleEventPrototype
    : (typeof ToggleEvent !== 'undefined' ? ToggleEvent.prototype : null)
  return Boolean(proto && 'source' in proto)
}

export function supportsTrustedTypes(env?: BrowserFeatureEnv): boolean {
  const tt = env && 'trustedTypes' in env
    ? env.trustedTypes
    : (globalThis as { trustedTypes?: { createPolicy?: unknown } }).trustedTypes
  return typeof tt?.createPolicy === 'function'
}

export function supportsScopedElementRegistries(env?: BrowserFeatureEnv): boolean {
  const Ctor = env && 'CustomElementRegistry' in env
    ? env.CustomElementRegistry
    : (globalThis as { CustomElementRegistry?: unknown }).CustomElementRegistry
  if (typeof Ctor !== 'function') return false
  try {
    const instance = new (Ctor as new () => unknown)()
    return Boolean(instance && typeof (instance as { define?: unknown }).define === 'function')
  } catch {
    return false
  }
}

export function supportsBaseSelect(env?: BrowserFeatureEnv): boolean {
  return cssSupports('appearance: base-select', env) && cssSupports('selector(::picker(select))', env)
}

export function supportsViewTransitionTypes(env?: BrowserFeatureEnv): boolean {
  const doc = env && 'document' in env ? env.document : (typeof document !== 'undefined' ? document : null)
  const hasApi = Boolean(doc && typeof (doc as Document & { startViewTransition?: unknown }).startViewTransition === 'function')
  return hasApi && cssSupports('selector(:active-view-transition-type(um-nav-forward))', env)
}

export function detectBrowserFeatures(env?: BrowserFeatureEnv): Record<BrowserFeatureId, boolean> {
  return {
    'css-scope': supportsCssScope(env),
    'container-style-queries': supportsStyleQueries(env),
    'custom-highlights': supportsCustomHighlights(env),
    'command-invoker': supportsCommandInvoker(env),
    'open-pseudo': supportsOpenPseudo(env),
    'toggle-event-source': supportsToggleEventSource(env),
    'trusted-types': supportsTrustedTypes(env),
    'scoped-element-registries': supportsScopedElementRegistries(env),
    'base-select': supportsBaseSelect(env),
    'view-transition-types': supportsViewTransitionTypes(env),
  }
}

export interface ContainerStyleFallbackOptions {
  /** Force the attribute fallback even when container style queries are supported. */
  forceFallback?: boolean
  env?: BrowserFeatureEnv
}

export interface ContainerStyleFallbackHandle {
  readonly mode: 'native' | 'fallback'
  sync: () => void
  dispose: () => void
}

const allowedParentVariants = new Set(['solid', 'bordered', 'flat', 'faded', 'light'])
const allowedParentColors = new Set(['default', 'primary', 'secondary', 'success', 'warning', 'danger'])

/**
 * Fallback for CSS container style queries (`--um-variant` / `--um-color`).
 * In browsers without `@container style(--...)`, mirrors computed custom properties or
 * `data-um-variant` / `data-um-color` onto `data-um-style-variant` / `data-um-style-color`.
 *
 * Call `sync()` after a change in a stylesheet or on an ancestor, which the observer cannot see.
 * Do not nest containers with different values: attributes have no "nearest wins" rule, so the
 * value that comes last in the stylesheet applies. Style queries have no such limit.
 */
export function syncContainerStyleFallback(
  container: HTMLElement,
  options: ContainerStyleFallbackOptions = {},
): ContainerStyleFallbackHandle {
  const useNative = !options.forceFallback && supportsStyleQueries(options.env)
  if (useNative) {
    delete container.dataset.umStyleVariant
    delete container.dataset.umStyleColor
    return {
      mode: 'native',
      sync: () => {},
      dispose: () => {},
    }
  }

  const readToken = (prop: string, fallbackAttr: string, allowed: Set<string>): string | undefined => {
    const view = container.ownerDocument?.defaultView
    const computed = view?.getComputedStyle(container).getPropertyValue(prop).trim()
    const raw = computed || container.getAttribute(fallbackAttr)?.trim() || ''
    return allowed.has(raw) ? raw : undefined
  }

  const sync = () => {
    const variant = readToken('--um-variant', 'data-um-variant', allowedParentVariants)
    const color = readToken('--um-color', 'data-um-color', allowedParentColors)
    if (variant) container.dataset.umStyleVariant = variant
    else delete container.dataset.umStyleVariant
    if (color) container.dataset.umStyleColor = color
    else delete container.dataset.umStyleColor
  }

  sync()
  const observer = typeof MutationObserver === 'function'
    ? new MutationObserver(sync)
    : undefined
  observer?.observe(container, {
    attributes: true,
    attributeFilter: ['style', 'class', 'data-um-variant', 'data-um-color'],
  })

  return {
    mode: 'fallback',
    sync,
    dispose() {
      observer?.disconnect()
      delete container.dataset.umStyleVariant
      delete container.dataset.umStyleColor
    },
  }
}

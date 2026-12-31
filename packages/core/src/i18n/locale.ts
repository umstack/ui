/** Inline text reading direction. */
export type TextDirection = 'ltr' | 'rtl'

/** Resolved BCP 47 locale tag and its reading direction. */
export interface LocaleInfo {
  readonly locale: string
  readonly direction: TextDirection
}

/**
 * Languages whose default script runs right to left.
 * Used as a fallback when `Intl.Locale` does not expose `getTextInfo()`/`textInfo`.
 */
const rtlLanguages = new Set([
  'ar', 'arc', 'az-arab', 'ckb', 'dv', 'fa', 'he', 'iw', 'ji', 'khw',
  'ks', 'ku-arab', 'ms-arab', 'nqo', 'pa-arab', 'ps', 'sd', 'syr', 'ug', 'ur', 'uz-arab', 'yi',
])

const rtlScripts = new Set([
  'adlm', 'arab', 'aran', 'armi', 'avst', 'chrs', 'cprt', 'elym', 'hatr', 'hebr',
  'hung', 'khar', 'lydi', 'mand', 'mani', 'mend', 'merc', 'mero', 'narb', 'nbat',
  'nkoo', 'orkh', 'palm', 'phli', 'phlp', 'phnx', 'prti', 'rohg', 'samr', 'sarb',
  'sogd', 'sogo', 'syrc', 'thaa', 'yezi',
])

/** Normalize a BCP 47 locale tag, falling back to `'en'` when empty or invalid. */
export function normalizeLocale(locale?: string | null): string {
  const trimmed = locale?.trim()
  if (!trimmed) return 'en'
  try {
    return Intl.getCanonicalLocales(trimmed)[0] ?? 'en'
  } catch {
    return 'en'
  }
}

/** Whether a BCP 47 locale tag is read right to left. */
export function isRtlLocale(locale: string): boolean {
  const normalized = normalizeLocale(locale)
  try {
    const parsed = new Intl.Locale(normalized) as Intl.Locale & {
      getTextInfo?: () => { direction?: string }
      textInfo?: { direction?: string }
    }
    const info = parsed.getTextInfo?.() ?? parsed.textInfo
    // rtl: reading CLDR script direction from Intl.Locale, not DOM layout.
    if (info?.direction === 'rtl') return true
    if (info?.direction === 'ltr') return false
    const script = parsed.script?.toLowerCase()
    if (script) return rtlScripts.has(script)
    const language = parsed.language.toLowerCase()
    return rtlLanguages.has(language)
  } catch {
    const primary = normalized.split('-')[0]?.toLowerCase() ?? ''
    return rtlLanguages.has(primary)
  }
}

/** Reading direction for a BCP 47 locale tag. */
export function getLocaleDirection(locale: string): TextDirection {
  return isRtlLocale(locale) ? 'rtl' : 'ltr'
}

/**
 * Ordered lowercase lookup chain for a BCP 47 tag, from most specific to primary language.
 * Example: `'uk-UA-u-ca-gregory'` -> `['uk-ua', 'uk']`, `'zh-Hant-TW'` -> `['zh-hant-tw', 'zh-hant', 'zh']`.
 */
export function localeFallbackChain(locale: string): string[] {
  const normalized = normalizeLocale(locale)
  const base = normalized.split('-u-')[0]!.split('-t-')[0]!.split('-x-')[0]!
  const parts = base.toLowerCase().split('-').filter(Boolean)
  const chain: string[] = []
  for (let i = parts.length; i >= 1; i--) {
    const tag = parts.slice(0, i).join('-')
    if (!chain.includes(tag)) chain.push(tag)
  }
  return chain
}

/** Nearest non-empty `lang` attribute on `element` or its ancestors, falling back to `<html lang>`. */
export function resolveNearestLang(element?: Element | null): string | undefined {
  const closest = element?.closest('[lang]')
  const nearest = closest?.getAttribute('lang')?.trim()
  if (nearest) return nearest
  if (typeof document !== 'undefined') {
    const docLang = document.documentElement?.getAttribute('lang')?.trim()
    if (docLang) return docLang
  }
  return undefined
}

/** Browser language preference, or `'en'` when unavailable (for example on the server). */
export function getBrowserLocale(): string {
  if (typeof navigator === 'undefined') return 'en'
  const candidate = navigator.language || navigator.languages?.[0]
  return normalizeLocale(candidate)
}

/**
 * Resolve `{ locale, direction }` without an explicit provider.
 * Checks the nearest `lang` attribute on the page first, then the browser language, then `'en'`.
 */
export function resolveDefaultLocale(element?: Element | null): LocaleInfo {
  if (typeof document === 'undefined') return { locale: 'en', direction: 'ltr' }
  const lang = resolveNearestLang(element)
  const locale = lang ? normalizeLocale(lang) : getBrowserLocale()
  // Respect an explicit `dir` attribute on the nearest scoped element when present.
  const dirHost = element?.closest('[dir]') ?? document.documentElement
  const explicitDir = dirHost?.getAttribute('dir')?.toLowerCase()
  // rtl: reading explicit HTML dir attribute alongside resolved locale.
  const direction: TextDirection = explicitDir === 'rtl' || explicitDir === 'ltr'
    ? explicitDir
    : getLocaleDirection(locale)
  return { locale, direction }
}

/**
 * Subscribe to page `lang`/`dir` attribute changes and browser `languagechange` events.
 * Returns a cleanup callback. Uses no global mutable state.
 */
export function observeDocumentLocale(
  callback: (info: LocaleInfo) => void,
  element?: Element | null,
): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
  let last = resolveDefaultLocale(element)
  const notify = () => {
    const next = resolveDefaultLocale(element)
    if (next.locale !== last.locale || next.direction !== last.direction) {
      last = next
      callback(next)
    }
  }
  const observer = typeof MutationObserver !== 'undefined' ? new MutationObserver(notify) : undefined
  if (observer) {
    const targets = new Set<Element>()
    if (document.documentElement) targets.add(document.documentElement)
    let cursor: Element | null | undefined = element
    while (cursor) {
      targets.add(cursor)
      cursor = cursor.parentElement
    }
    for (const target of targets) {
      observer.observe(target, { attributes: true, attributeFilter: ['lang', 'dir'] })
    }
  }
  window.addEventListener('languagechange', notify)
  return () => {
    observer?.disconnect()
    window.removeEventListener('languagechange', notify)
  }
}

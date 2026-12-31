import type { LocaleDictionary } from '@umstack/core'
import { pseudolocalize } from '@umstack/core/pseudo-locale'
import type { MessageKey, PlaygroundCategory, PlaygroundUiBundle, PluralCategory } from './ui-locales/types'

export type { MessageKey, PlaygroundUiBundle, PluralCategory }

export type RealLocale = 'en' | 'uk' | 'pl' | 'de' | 'fr' | 'es' | 'ar'
export type Locale = RealLocale | 'pseudo'

export interface LocaleOption {
  readonly code: Locale
  readonly label: string
  readonly htmlLang: string
  readonly dir: 'ltr' | 'rtl'
  readonly source: 'built-in' | 'app' | 'pseudo'
}

export const SUPPORTED_LOCALES: readonly LocaleOption[] = [
  { code: 'en', label: 'English', htmlLang: 'en', dir: 'ltr', source: 'built-in' },
  { code: 'uk', label: 'Українська', htmlLang: 'uk', dir: 'ltr', source: 'built-in' },
  { code: 'pl', label: 'Polski', htmlLang: 'pl', dir: 'ltr', source: 'built-in' },
  { code: 'de', label: 'Deutsch', htmlLang: 'de', dir: 'ltr', source: 'built-in' },
  { code: 'fr', label: 'Français', htmlLang: 'fr', dir: 'ltr', source: 'app' },
  { code: 'es', label: 'Español', htmlLang: 'es', dir: 'ltr', source: 'app' },
  { code: 'ar', label: 'العربية', htmlLang: 'ar', dir: 'rtl', source: 'app' },
  { code: 'pseudo', label: 'Long test (Pseudo)', htmlLang: 'qps-ploc', dir: 'ltr', source: 'pseudo' },
] as const

const LOCALE_BY_CODE = new Map<Locale, LocaleOption>(SUPPORTED_LOCALES.map(item => [item.code, item]))
const REAL_LOCALES = new Set<string>(['en', 'uk', 'pl', 'de', 'fr', 'es', 'ar'])
const ALL_LOCALES = new Set<string>([...REAL_LOCALES, 'pseudo'])

export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === 'string' && ALL_LOCALES.has(value)
}

export function getLocaleOption(code: Locale): LocaleOption {
  return LOCALE_BY_CODE.get(code) ?? SUPPORTED_LOCALES[0]!
}

export function getLocaleDirection(code: Locale = locale): 'ltr' | 'rtl' {
  return getLocaleOption(code).dir
}

/** Detect the best matching playground locale from browser language preferences. */
export function detectBrowserLocale(languages?: readonly string[]): RealLocale {
  const list = languages ?? (
    typeof navigator === 'undefined'
      ? []
      : navigator.languages?.length
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
  )
  for (const tag of list) {
    if (!tag) continue
    const primary = tag.trim().toLowerCase().split(/[-_]/)[0] ?? ''
    if (REAL_LOCALES.has(primary)) return primary as RealLocale
  }
  return 'en'
}

export interface LocaleLoaders {
  loadUi: (code: RealLocale) => Promise<PlaygroundUiBundle<PluralCategory>>
  loadComponentPack: (code: RealLocale) => Promise<LocaleDictionary | null>
  loadCatalogDescriptions: (code: RealLocale) => Promise<Readonly<Record<string, string>> | null>
}

const defaultUiImports: Record<RealLocale, () => Promise<{ uiLocale: PlaygroundUiBundle<PluralCategory> }>> = {
  en: () => import('./ui-locales/en') as Promise<{ uiLocale: PlaygroundUiBundle<PluralCategory> }>,
  uk: () => import('./ui-locales/uk') as Promise<{ uiLocale: PlaygroundUiBundle<PluralCategory> }>,
  pl: () => import('./ui-locales/pl') as Promise<{ uiLocale: PlaygroundUiBundle<PluralCategory> }>,
  de: () => import('./ui-locales/de') as Promise<{ uiLocale: PlaygroundUiBundle<PluralCategory> }>,
  fr: () => import('./ui-locales/fr') as Promise<{ uiLocale: PlaygroundUiBundle<PluralCategory> }>,
  es: () => import('./ui-locales/es') as Promise<{ uiLocale: PlaygroundUiBundle<PluralCategory> }>,
  ar: () => import('./ui-locales/ar') as Promise<{ uiLocale: PlaygroundUiBundle<PluralCategory> }>,
}

// Library ships built-in en/uk/pl/de. Playground adds fr/es/ar through the public defineLocale() API.
const defaultComponentPackImports: Record<RealLocale, () => Promise<LocaleDictionary>> = {
  en: () => import('@umstack/core/locales/en').then(m => m.en),
  uk: () => import('@umstack/core/locales/uk').then(m => m.uk),
  pl: () => import('@umstack/core/locales/pl').then(m => m.pl),
  de: () => import('@umstack/core/locales/de').then(m => m.de),
  fr: () => import('./locales/fr').then(m => m.fr),
  es: () => import('./locales/es').then(m => m.es),
  ar: () => import('./locales/ar').then(m => m.ar),
}

// Slot for per-language component description catalogs (only uk exists today; others fall back to en with lang="en").
const defaultCatalogDescriptionImports: Partial<Record<RealLocale, () => Promise<Readonly<Record<string, string>>>>> = {
  uk: () => import('./catalog-uk').then(m => m.catalogUk),
}

let activeLoaders: LocaleLoaders = {
  async loadUi(code) {
    return (await defaultUiImports[code]()).uiLocale
  },
  async loadComponentPack(code) {
    return defaultComponentPackImports[code]()
  },
  async loadCatalogDescriptions(code) {
    const loader = defaultCatalogDescriptionImports[code]
    return loader ? loader() : null
  },
}

/**
 * Override dynamic loaders (intended for tests covering lazy loading, failures, and retry).
 * @public The tests import a new copy of this module for each visit, which knip cannot follow.
 */
export function configureLocaleLoaders(overrides: Partial<LocaleLoaders>): void {
  activeLoaders = { ...activeLoaders, ...overrides }
}

const storageKey = 'umstack-playground-locale'
const urlParameter = 'lang'
const listeners = new Set<() => void>()

const uiCache = new Map<RealLocale, PlaygroundUiBundle<PluralCategory>>()
const componentPackCache = new Map<RealLocale, LocaleDictionary>()
const descriptionCache = new Map<RealLocale, Readonly<Record<string, string>>>()

export interface LocaleLoadError {
  readonly locale: Locale
  readonly label: string
  readonly message: string
}

let locale: Locale = resolveInitialLocale()
let loading = false
let loadError: LocaleLoadError | null = null
let activeRequestId = 0

/** The language of a shared link, such as `?lang=pl#button`. */
function urlLocale(): Locale | null {
  if (typeof location === 'undefined') return null
  const value = new URLSearchParams(location.search).get(urlParameter)
  return isSupportedLocale(value) ? value : null
}

/** Puts a language that the visitor chose into the address, so that a copied link opens in it. */
function rememberInUrl(next: Locale): void {
  if (typeof history === 'undefined' || typeof location === 'undefined') return
  try {
    const url = new URL(location.href)
    url.searchParams.set(urlParameter, next)
    history.replaceState(history.state, '', url)
  } catch {
    // Pages without a normal address, such as sandboxed frames, keep the choice in storage only.
  }
}

// The same order is in the inline script of index.html: link, saved choice, browser language.
function resolveInitialLocale(): Locale {
  const fromUrl = urlLocale()
  if (fromUrl) return fromUrl
  try {
    const saved = localStorage.getItem(storageKey)
    if (isSupportedLocale(saved)) return saved
  } catch {
    // Storage can be disabled; language selection still works for this session.
  }
  return detectBrowserLocale()
}

function applyDocumentLocale(next: Locale): void {
  if (typeof document === 'undefined') return
  const opt = getLocaleOption(next)
  document.documentElement.lang = opt.htmlLang
  document.documentElement.dir = opt.dir
}

function notify(): void {
  for (const listener of listeners) listener()
}

function targetBundleCode(loc: Locale): RealLocale {
  return loc === 'pseudo' ? 'en' : loc
}

async function fetchLocaleResources(next: Locale): Promise<void> {
  const code = targetBundleCode(next)
  const tasks: Promise<unknown>[] = []

  if (!uiCache.has(code)) {
    tasks.push(
      activeLoaders.loadUi(code).then(bundle => {
        uiCache.set(code, bundle)
      }),
    )
  }

  if (!componentPackCache.has(code)) {
    tasks.push(
      activeLoaders.loadComponentPack(code).then(pack => {
        if (pack) componentPackCache.set(code, pack)
      }),
    )
  }

  if (!descriptionCache.has(code)) {
    tasks.push(
      activeLoaders.loadCatalogDescriptions(code).then(map => {
        if (map) descriptionCache.set(code, map)
      }),
    )
  }

  await Promise.all(tasks)
}

function formatError(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message.trim()
  return String(error)
}

/**
 * Load the saved (or browser-detected) language before rendering the shell so
 * there is no flash of English. Returns `true` when loaded cleanly.
 */
export async function initLocale(): Promise<boolean> {
  const initial = resolveInitialLocale()
  locale = initial
  applyDocumentLocale(initial)
  return loadAndActivate(initial, false)
}

async function loadAndActivate(next: Locale, persist: boolean): Promise<boolean> {
  const requestId = ++activeRequestId
  loading = true
  loadError = null
  notify()

  try {
    await fetchLocaleResources(next)
    if (requestId !== activeRequestId) return false
    loading = false
    loadError = null
    locale = next
    applyDocumentLocale(next)
    if (persist) {
      try {
        localStorage.setItem(storageKey, next)
      } catch {
        // Do not let storage failures prevent rendering or changing the language.
      }
      rememberInUrl(next)
    }
    notify()
    return true
  } catch (error) {
    if (requestId !== activeRequestId) return false
    // The first language of a visit has nothing to fall back to yet.
    if (!uiCache.has(targetBundleCode(locale))) await showEnglish()
    if (requestId !== activeRequestId) return false
    loading = false
    loadError = {
      locale: next,
      label: getLocaleOption(next).label,
      message: formatError(error),
    }
    notify()
    return false
  }
}

async function showEnglish(): Promise<void> {
  locale = 'en'
  applyDocumentLocale('en')
  // Without English too there is no connection at all. The error message keeps its own English text.
  await fetchLocaleResources('en').catch(() => undefined)
}

export function getLocale(): Locale {
  return locale
}

export function isLocaleLoading(): boolean {
  return loading
}

export function getLocaleLoadError(): LocaleLoadError | null {
  return loadError
}

/** Returns `'uk'` or `'en'` for bilingual helpers like `amountInWords` that only support Ukrainian and English. */
export function getContentLocale(): 'en' | 'uk' {
  return locale === 'uk' ? 'uk' : 'en'
}

/** Whether the long texts of the documentation pages exist in the active language. */
export function hasPageTexts(): boolean {
  return locale === 'uk' || locale === 'en' || locale === 'pseudo'
}

/** Whether component/prop catalog prose is translated in the active language. */
export function hasTranslatedDescriptions(loc: Locale = locale): boolean {
  if (loc === 'en' || loc === 'pseudo') return true
  return descriptionCache.has(loc)
}

let previewDirection: 'ltr' | 'rtl' | null = null

/** Direction of the component demos: the direction of the language, unless the demo switch changed it. */
export function getPreviewDirection(): 'ltr' | 'rtl' {
  return previewDirection ?? getLocaleDirection()
}

export function setPreviewDirection(next: 'ltr' | 'rtl'): void {
  previewDirection = next === getLocaleDirection() ? null : next
}

/** Active demo configuration for `<um-locale>` and every framework `<I18nProvider>`. */
export function getActiveDemoI18n(): {
  readonly locale: string
  readonly direction: 'ltr' | 'rtl'
  readonly locales: readonly LocaleDictionary[]
} {
  if (locale === 'pseudo') {
    const enPack = componentPackCache.get('en')
    return { locale: 'en', direction: getPreviewDirection(), locales: enPack ? [enPack] : [] }
  }
  const pack = componentPackCache.get(locale)
  return {
    locale,
    direction: getPreviewDirection(),
    locales: pack ? [pack] : [],
  }
}

export function getLoadedCategoryMap(loc: Locale = locale): Readonly<Record<string, string>> {
  const bundle = uiCache.get(targetBundleCode(loc))
  return bundle?.categories ?? {}
}

export function getLoadedDescriptionMap(loc: Locale = locale): Readonly<Record<string, string>> {
  if (loc === 'pseudo') return {}
  return descriptionCache.get(loc) ?? {}
}

export function setLocale(next: Locale): Promise<boolean> {
  if (!isSupportedLocale(next)) return Promise.resolve(false)
  if (locale === next && uiCache.has(targetBundleCode(next)) && !loadError) {
    applyDocumentLocale(next)
    return Promise.resolve(true)
  }
  return loadAndActivate(next, true)
}

export function retryLocaleLoad(): Promise<boolean> {
  if (!loadError) return Promise.resolve(true)
  return loadAndActivate(loadError.locale, true)
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const fallbackMessages: Partial<Record<MessageKey, string>> = {
  'locale.loading': 'Loading language…',
  'locale.loadError': 'Could not load {language}. Check your connection and try again.',
  'locale.retry': 'Retry',
}

function activeBundle(): PlaygroundUiBundle<PluralCategory> | undefined {
  return uiCache.get(targetBundleCode(locale)) ?? uiCache.get('en')
}

function interpolate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const bundle = activeBundle()
  const raw = bundle?.messages[key] ?? fallbackMessages[key] ?? key
  const template = locale === 'pseudo' ? pseudolocalize(raw) : raw
  return interpolate(template, params)
}

export function componentCount(count: number): string {
  const intlLocale = locale === 'pseudo' ? 'en' : locale
  const bundle = activeBundle()
  const forms = bundle?.plurals.componentCount
  const form = new Intl.PluralRules(intlLocale).select(count) as PluralCategory
  const raw = (count === 0 && forms?.zero) ? forms.zero : forms?.[form] ?? forms?.other ?? '{count} components'
  const template = locale === 'pseudo' ? pseudolocalize(raw) : raw
  return interpolate(template, { count: new Intl.NumberFormat(intlLocale).format(count) })
}

export function categoryLabel(category: string): string {
  if (locale === 'pseudo') return pseudolocalize(category)
  const bundle = activeBundle()
  return bundle?.categories[category as PlaygroundCategory] ?? category
}

/** Catalog prose is localized when a language catalog is loaded; otherwise stays in English. */
export function translateDescription(description: string): string {
  if (locale === 'pseudo') return pseudolocalize(description)
  const map = descriptionCache.get(locale)
  return map?.[description] ?? description
}

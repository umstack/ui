import '@umstack/core/css/locale'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  createFilter,
  createI18nContext,
  defaultI18nContext,
  defineLocale,
  definePartialLocale,
  formatLocalizedNumber,
  getCollator,
  getDateFormatter,
  getFirstDayOfWeek,
  getListFormatter,
  getNumberFormatter,
  getRelativeTimeFormatter,
  isValidPartialNumber,
  observeDocumentLocale,
  parseLocalizedNumber,
  resolveDefaultLocale,
} from '@umstack/core'
import type {
  FullLocaleDictionary,
  I18nConfig,
  I18nContextValue,
  LocaleDictionary,
  LocaleFilter,
  LocaleInfo,
  LocaleInput,
  LocalizedMessages,
  MessageKey,
  PartialLocalizedMessages,
  TextDirection,
} from '@umstack/core'

export {
  createI18nContext,
  defaultI18nContext,
  defineLocale,
  definePartialLocale,
  formatLocalizedNumber,
  getFirstDayOfWeek,
  isValidPartialNumber,
  parseLocalizedNumber,
}
export type {
  FullLocaleDictionary,
  I18nConfig,
  I18nContextValue,
  LocaleDictionary,
  LocaleFilter,
  LocaleInfo,
  LocaleInput,
  LocalizedMessages,
  MessageKey,
  PartialLocalizedMessages,
  TextDirection,
}

export interface I18nProviderProps extends I18nConfig {
  /** Render a `display: contents` wrapper with `lang` and `dir` attributes. Set to `false` when wrapping `<html>`. */
  wrapper?: boolean
  children?: ReactNode
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({
  locale,
  direction,
  locales,
  messages,
  wrapper = true,
  children,
}: I18nProviderProps) {
  const parent = useContext(I18nContext)
  const value = useMemo(
    () => createI18nContext({ locale, direction, locales, messages }, parent ?? undefined),
    [locale, direction, locales, messages, parent],
  )
  const content = wrapper === false
    ? children
    : (
        <div data-um-locale="" lang={value.locale} dir={value.direction}>
          {children}
        </div>
      )
  return <I18nContext.Provider value={value}>{content}</I18nContext.Provider>
}

const SERVER_FALLBACK_SNAPSHOT = 'en|ltr'

function subscribeDocumentLocale(onStoreChange: () => void): () => void {
  return observeDocumentLocale(() => onStoreChange())
}

function getDocumentLocaleSnapshot(): string {
  const info = resolveDefaultLocale()
  return `${info.locale}|${info.direction}`
}

function getServerLocaleSnapshot(): string {
  return SERVER_FALLBACK_SNAPSHOT
}

function parseSnapshot(snapshot: string): LocaleInfo {
  const sep = snapshot.lastIndexOf('|')
  const locale = snapshot.slice(0, sep) || 'en'
  // rtl: decoding serialized TextDirection token from snapshot string.
  const direction: TextDirection = snapshot.slice(sep + 1) === 'rtl' ? 'rtl' : 'ltr'
  return { locale, direction }
}

/**
 * Access the active localization context.
 * Without a provider, follows the nearest `lang` attribute and then the browser language
 * without hydration mismatch between server and browser.
 */
export function useI18n(elementRef?: RefObject<Element | null>): I18nContextValue {
  const provided = useContext(I18nContext)
  const docSnapshot = useSyncExternalStore(
    provided ? noopSubscribe : subscribeDocumentLocale,
    provided ? getServerLocaleSnapshot : getDocumentLocaleSnapshot,
    getServerLocaleSnapshot,
  )
  const [scoped, setScoped] = useState<LocaleInfo | null>(null)

  useEffect(() => {
    if (provided || !elementRef) {
      setScoped(null)
      return
    }
    const el = elementRef.current
    if (!el) return
    const current = resolveDefaultLocale(el)
    setScoped(prev => (prev && prev.locale === current.locale && prev.direction === current.direction ? prev : current))
    return observeDocumentLocale(next => setScoped(next), el)
  }, [provided, elementRef, docSnapshot])

  return useMemo(() => {
    if (provided) return provided
    const info = scoped ?? parseSnapshot(docSnapshot)
    return defaultI18nContext(info.locale, info.direction)
  }, [provided, scoped, docSnapshot])
}

function noopSubscribe(): () => void {
  return () => {}
}

/** Return the active `{ locale, direction }`. */
export function useLocale(elementRef?: RefObject<Element | null>): LocaleInfo {
  const { locale, direction } = useI18n(elementRef)
  return useMemo(() => ({ locale, direction }), [locale, direction])
}

function optionsKey(options?: object): string {
  if (!options) return ''
  const entries = Object.entries(options)
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return entries.length ? JSON.stringify(entries) : ''
}

/** Return a cached `Intl.DateTimeFormat` for the current locale. */
export function useDateFormatter(options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const { locale } = useI18n()
  const key = optionsKey(options)
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- keyed by serialized optionsKey(options) so inline option literals stay stable
  return useMemo(() => getDateFormatter(locale, options), [locale, key])
}

/** Return a cached `Intl.NumberFormat` for the current locale. */
export function useNumberFormatter(options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const { locale } = useI18n()
  const key = optionsKey(options)
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- keyed by serialized optionsKey(options) so inline option literals stay stable
  return useMemo(() => getNumberFormatter(locale, options), [locale, key])
}

/** Return a cached `Intl.ListFormat` for the current locale. */
export function useListFormatter(options?: Intl.ListFormatOptions): Intl.ListFormat {
  const { locale } = useI18n()
  const key = optionsKey(options)
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- keyed by serialized optionsKey(options) so inline option literals stay stable
  return useMemo(() => getListFormatter(locale, options), [locale, key])
}

/** Return a cached `Intl.RelativeTimeFormat` for the current locale. */
export function useRelativeTimeFormatter(
  options?: Intl.RelativeTimeFormatOptions,
): Intl.RelativeTimeFormat {
  const { locale } = useI18n()
  const key = optionsKey(options)
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- keyed by serialized optionsKey(options) so inline option literals stay stable
  return useMemo(() => getRelativeTimeFormatter(locale, options), [locale, key])
}

/** Return a cached `Intl.Collator` for the current locale. */
export function useCollator(options?: Intl.CollatorOptions): Intl.Collator {
  const { locale } = useI18n()
  const key = optionsKey(options)
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- keyed by serialized optionsKey(options) so inline option literals stay stable
  return useMemo(() => getCollator(locale, options), [locale, key])
}

/** Return locale-aware `startsWith`, `endsWith`, and `contains` search matchers. */
export function useFilter(options?: Intl.CollatorOptions): LocaleFilter {
  const { locale } = useI18n()
  const key = optionsKey(options)
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- keyed by serialized optionsKey(options) so inline option literals stay stable
  return useMemo(() => createFilter(locale, options), [locale, key])
}

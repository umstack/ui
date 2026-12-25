import '@umstack/core/css/locale'
import {
  createContext,
  createMemo,
  createSignal,
  onSettled,
  Show,
  useContext,
  type Accessor,
} from 'solid-js'
import type { JSX } from '@solidjs/web'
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

type MaybeAccessor<T> = T | (() => T)

function read<T>(value: MaybeAccessor<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

export interface I18nProviderProps extends I18nConfig {
  /** Render a `display: contents` wrapper with `lang` and `dir` attributes. */
  wrapper?: boolean
  children?: JSX.Element
}

const I18nContext = createContext<Accessor<I18nContextValue> | null>(null)

export function I18nProvider(props: I18nProviderProps) {
  const parent = useContext(I18nContext)
  const value = createMemo(() => createI18nContext({
    locale: props.locale,
    direction: props.direction,
    locales: props.locales,
    messages: props.messages,
  }, parent ? parent() : undefined))

  return (
    <I18nContext value={value}>
      <Show
        when={props.wrapper !== false}
        fallback={props.children}
      >
        <div data-um-locale="" lang={value().locale} dir={value().direction}>
          {props.children}
        </div>
      </Show>
    </I18nContext>
  )
}

/** Access the active localization context as a Solid accessor. */
export function useI18n(element?: () => Element | null | undefined): Accessor<I18nContextValue> {
  const provided = useContext(I18nContext)
  if (provided) return provided

  const [fallback, setFallback] = createSignal<LocaleInfo>({ locale: 'en', direction: 'ltr' })
  onSettled(() => {
    const el = element?.() ?? undefined
    setFallback(resolveDefaultLocale(el))
    return observeDocumentLocale(next => setFallback(next), el)
  })
  return createMemo(() => {
    const info = fallback()
    return defaultI18nContext(info.locale, info.direction)
  })
}

/** Return the active `{ locale, direction }` as a Solid accessor. */
export function useLocale(element?: () => Element | null | undefined): Accessor<LocaleInfo> {
  const i18n = useI18n(element)
  return createMemo(() => ({ locale: i18n().locale, direction: i18n().direction }))
}

/** Return a cached `Intl.DateTimeFormat` accessor for the current locale. */
export function useDateFormatter(
  options?: MaybeAccessor<Intl.DateTimeFormatOptions | undefined>,
): Accessor<Intl.DateTimeFormat> {
  const i18n = useI18n()
  return createMemo(() => getDateFormatter(i18n().locale, read(options)))
}

/** Return a cached `Intl.NumberFormat` accessor for the current locale. */
export function useNumberFormatter(
  options?: MaybeAccessor<Intl.NumberFormatOptions | undefined>,
): Accessor<Intl.NumberFormat> {
  const i18n = useI18n()
  return createMemo(() => getNumberFormatter(i18n().locale, read(options)))
}

/** Return a cached `Intl.ListFormat` accessor for the current locale. */
export function useListFormatter(
  options?: MaybeAccessor<Intl.ListFormatOptions | undefined>,
): Accessor<Intl.ListFormat> {
  const i18n = useI18n()
  return createMemo(() => getListFormatter(i18n().locale, read(options)))
}

/** Return a cached `Intl.RelativeTimeFormat` accessor for the current locale. */
export function useRelativeTimeFormatter(
  options?: MaybeAccessor<Intl.RelativeTimeFormatOptions | undefined>,
): Accessor<Intl.RelativeTimeFormat> {
  const i18n = useI18n()
  return createMemo(() => getRelativeTimeFormatter(i18n().locale, read(options)))
}

/** Return a cached `Intl.Collator` accessor for the current locale. */
export function useCollator(
  options?: MaybeAccessor<Intl.CollatorOptions | undefined>,
): Accessor<Intl.Collator> {
  const i18n = useI18n()
  return createMemo(() => getCollator(i18n().locale, read(options)))
}

/** Return locale-aware `startsWith`, `endsWith`, and `contains` search matchers. */
export function useFilter(
  options?: MaybeAccessor<Intl.CollatorOptions | undefined>,
): Accessor<LocaleFilter> {
  const i18n = useI18n()
  return createMemo(() => createFilter(i18n().locale, read(options)))
}

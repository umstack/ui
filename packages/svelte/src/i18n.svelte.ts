import { getContext, setContext } from 'svelte'
import {
  createFilter,
  createI18nContext,
  defaultI18nContext,
  getCollator,
  getDateFormatter,
  getListFormatter,
  getNumberFormatter,
  getRelativeTimeFormatter,
  observeDocumentLocale,
  resolveDefaultLocale,
} from '@umstack/core'
import type {
  I18nConfig,
  I18nContextValue,
  LocaleFilter,
  LocaleInfo,
  LocalizedMessages,
  MessageKey,
  MessageParams,
  TextDirection,
} from '@umstack/core'

export interface I18nContextRef {
  readonly current: I18nContextValue
}

export const i18nContextKey = Symbol('um-i18n')

export function setI18nContext(getter: () => I18nContextValue): void {
  setContext<I18nContextRef>(i18nContextKey, {
    get current() {
      return getter()
    },
  })
}

export function getParentI18nContext(): I18nContextRef | undefined {
  return getContext<I18nContextRef | undefined>(i18nContextKey)
}

export function createDerivedI18n(config: () => I18nConfig): I18nContextValue {
  const parent = getParentI18nContext()
  return createI18nContext(config(), parent?.current)
}

export interface ReactiveI18n {
  readonly current: I18nContextValue
  readonly locale: string
  readonly direction: TextDirection
  readonly hasProvider: boolean
  t<K extends MessageKey>(key: K, fallback: LocalizedMessages[K], params?: MessageParams): string
}

export interface ReactiveLocale {
  readonly locale: string
  readonly direction: TextDirection
}

export interface ReactiveValue<T> {
  readonly current: T
}

type MaybeGetter<T> = T | (() => T)

function resolve<T>(value: MaybeGetter<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

/**
 * Access the active localization context in Svelte 5.
 * Reactive via runes; without a provider, follows the nearest `lang` attribute and then browser language
 * on the client while staying `'en'` during SSR to avoid hydration mismatch.
 */
export function useI18n(element?: () => Element | null | undefined): ReactiveI18n {
  const provided = getContext<I18nContextRef | undefined>(i18nContextKey)
  if (provided) {
    return {
      get current() { return provided.current },
      get locale() { return provided.current.locale },
      get direction() { return provided.current.direction },
      get hasProvider() { return provided.current.hasProvider },
      t(key, fallback, params) { return provided.current.t(key, fallback, params) },
    }
  }

  let fallback = $state<LocaleInfo>({ locale: 'en', direction: 'ltr' })
  $effect(() => {
    const el = element?.() ?? undefined
    fallback = resolveDefaultLocale(el)
    return observeDocumentLocale(next => {
      fallback = next
    }, el)
  })
  const current = $derived(defaultI18nContext(fallback.locale, fallback.direction))
  return {
    get current() { return current },
    get locale() { return current.locale },
    get direction() { return current.direction },
    get hasProvider() { return current.hasProvider },
    t(key, fallbackText, params) { return current.t(key, fallbackText, params) },
  }
}

/** Return the active `{ locale, direction }` with reactive getters. */
export function useLocale(element?: () => Element | null | undefined): ReactiveLocale {
  const i18n = useI18n(element)
  return {
    get locale() { return i18n.locale },
    get direction() { return i18n.direction },
  }
}

/** Return a cached `Intl.DateTimeFormat` reactive wrapper for the current locale. */
export function useDateFormatter(
  options?: MaybeGetter<Intl.DateTimeFormatOptions | undefined>,
): ReactiveValue<Intl.DateTimeFormat> {
  const i18n = useI18n()
  const current = $derived(getDateFormatter(i18n.locale, resolve(options)))
  return { get current() { return current } }
}

/** Return a cached `Intl.NumberFormat` reactive wrapper for the current locale. */
export function useNumberFormatter(
  options?: MaybeGetter<Intl.NumberFormatOptions | undefined>,
): ReactiveValue<Intl.NumberFormat> {
  const i18n = useI18n()
  const current = $derived(getNumberFormatter(i18n.locale, resolve(options)))
  return { get current() { return current } }
}

/** Return a cached `Intl.ListFormat` reactive wrapper for the current locale. */
export function useListFormatter(
  options?: MaybeGetter<Intl.ListFormatOptions | undefined>,
): ReactiveValue<Intl.ListFormat> {
  const i18n = useI18n()
  const current = $derived(getListFormatter(i18n.locale, resolve(options)))
  return { get current() { return current } }
}

/** Return a cached `Intl.RelativeTimeFormat` reactive wrapper for the current locale. */
export function useRelativeTimeFormatter(
  options?: MaybeGetter<Intl.RelativeTimeFormatOptions | undefined>,
): ReactiveValue<Intl.RelativeTimeFormat> {
  const i18n = useI18n()
  const current = $derived(getRelativeTimeFormatter(i18n.locale, resolve(options)))
  return { get current() { return current } }
}

/** Return a cached `Intl.Collator` reactive wrapper for the current locale. */
export function useCollator(
  options?: MaybeGetter<Intl.CollatorOptions | undefined>,
): ReactiveValue<Intl.Collator> {
  const i18n = useI18n()
  const current = $derived(getCollator(i18n.locale, resolve(options)))
  return { get current() { return current } }
}

/** Return locale-aware `startsWith`, `endsWith`, and `contains` search matchers. */
export function useFilter(
  options?: MaybeGetter<Intl.CollatorOptions | undefined>,
): ReactiveValue<LocaleFilter> {
  const i18n = useI18n()
  const current = $derived(createFilter(i18n.locale, resolve(options)))
  return { get current() { return current } }
}

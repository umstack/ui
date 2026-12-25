import type { Handle, RemixNode } from '@remix-run/component'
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
  /** Render a `display: contents` wrapper with `lang` and `dir` attributes. */
  wrapper?: boolean
  children?: RemixNode
}

class I18nStore extends EventTarget {
  value: I18nContextValue

  constructor(initial: I18nContextValue) {
    super()
    this.value = initial
  }

  set(next: I18nContextValue): boolean {
    if (
      next.locale === this.value.locale
      && next.direction === this.value.direction
      && next.locales === this.value.locales
      && next.messages === this.value.messages
    ) {
      return false
    }
    this.value = next
    return true
  }

  notify() {
    this.dispatchEvent(new Event('change'))
  }
}

export function I18nProvider(handle: Handle<I18nProviderProps, I18nStore>) {
  const parent = handle.context.get(I18nProvider)
  const initialProps = handle.props
  const store = new I18nStore(
    createI18nContext(
      {
        locale: initialProps.locale,
        direction: initialProps.direction,
        locales: initialProps.locales,
        messages: initialProps.messages,
      },
      parent?.value,
    ),
  )
  handle.context.set(store)

  if (parent) {
    parent.addEventListener('change', () => {
      if (handle.signal.aborted) return
      const current = handle.props
      const next = createI18nContext(
        {
          locale: current.locale,
          direction: current.direction,
          locales: current.locales,
          messages: current.messages,
        },
        parent.value,
      )
      if (store.set(next)) {
        store.notify()
        void handle.update()
      }
    }, { signal: handle.signal })
  }

  return () => {
    const props = handle.props
    const next = createI18nContext(
      {
        locale: props.locale,
        direction: props.direction,
        locales: props.locales,
        messages: props.messages,
      },
      parent?.value,
    )
    const changed = store.set(next)
    if (changed) {
      handle.queueTask(() => {
        if (!handle.signal.aborted) store.notify()
      })
    }
    if (props.wrapper === false) return props.children ?? null
    return (
      <div data-um-locale="" lang={next.locale} dir={next.direction} style={{ display: 'contents' }}>
        {props.children}
      </div>
    )
  }
}

type MaybeAccessor<T> = T | (() => T)

function read<T>(value: MaybeAccessor<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

/**
 * Call during setup and read `i18n()` in the render closure.
 * Without a provider, stays `'en'` during SSR and observes nearest `lang` / browser language on the client.
 */
export function useI18n(
  handle: Pick<Handle, 'context' | 'queueTask' | 'signal' | 'update'>,
  element?: () => Element | null | undefined,
): () => I18nContextValue {
  const store = handle.context.get(I18nProvider)
  if (store) {
    store.addEventListener('change', () => {
      if (!handle.signal.aborted) void handle.update()
    }, { signal: handle.signal })
    return () => store.value
  }

  let current: I18nContextValue = defaultI18nContext('en', 'ltr')
  let started = false
  let stopObserver: (() => void) | undefined

  handle.signal.addEventListener('abort', () => {
    stopObserver?.()
    stopObserver = undefined
  }, { once: true })

  handle.queueTask(() => {
    if (handle.signal.aborted || started || typeof document === 'undefined') return
    started = true
    const el = element?.() ?? undefined
    const apply = (info: LocaleInfo) => {
      if (handle.signal.aborted) return
      if (info.locale === current.locale && info.direction === current.direction) return
      current = defaultI18nContext(info.locale, info.direction)
      void handle.update()
    }
    apply(resolveDefaultLocale(el))
    stopObserver = observeDocumentLocale(apply, el)
  })

  return () => current
}

/** Call during setup and read `locale()` in the render closure. */
export function useLocale(
  handle: Pick<Handle, 'context' | 'queueTask' | 'signal' | 'update'>,
  element?: () => Element | null | undefined,
): () => LocaleInfo {
  const i18n = useI18n(handle, element)
  return () => {
    const { locale, direction } = i18n()
    return { locale, direction }
  }
}

/** Call during setup and read `formatter()` in the render closure. */
export function useDateFormatter(
  handle: Pick<Handle, 'context' | 'queueTask' | 'signal' | 'update'>,
  options?: MaybeAccessor<Intl.DateTimeFormatOptions | undefined>,
): () => Intl.DateTimeFormat {
  const i18n = useI18n(handle)
  return () => getDateFormatter(i18n().locale, read(options))
}

/** Call during setup and read `formatter()` in the render closure. */
export function useNumberFormatter(
  handle: Pick<Handle, 'context' | 'queueTask' | 'signal' | 'update'>,
  options?: MaybeAccessor<Intl.NumberFormatOptions | undefined>,
): () => Intl.NumberFormat {
  const i18n = useI18n(handle)
  return () => getNumberFormatter(i18n().locale, read(options))
}

/** Call during setup and read `formatter()` in the render closure. */
export function useListFormatter(
  handle: Pick<Handle, 'context' | 'queueTask' | 'signal' | 'update'>,
  options?: MaybeAccessor<Intl.ListFormatOptions | undefined>,
): () => Intl.ListFormat {
  const i18n = useI18n(handle)
  return () => getListFormatter(i18n().locale, read(options))
}

/** Call during setup and read `formatter()` in the render closure. */
export function useRelativeTimeFormatter(
  handle: Pick<Handle, 'context' | 'queueTask' | 'signal' | 'update'>,
  options?: MaybeAccessor<Intl.RelativeTimeFormatOptions | undefined>,
): () => Intl.RelativeTimeFormat {
  const i18n = useI18n(handle)
  return () => getRelativeTimeFormatter(i18n().locale, read(options))
}

/** Call during setup and read `collator()` in the render closure. */
export function useCollator(
  handle: Pick<Handle, 'context' | 'queueTask' | 'signal' | 'update'>,
  options?: MaybeAccessor<Intl.CollatorOptions | undefined>,
): () => Intl.Collator {
  const i18n = useI18n(handle)
  return () => getCollator(i18n().locale, read(options))
}

/** Call during setup and read `filter()` in the render closure. */
export function useFilter(
  handle: Pick<Handle, 'context' | 'queueTask' | 'signal' | 'update'>,
  options?: MaybeAccessor<Intl.CollatorOptions | undefined>,
): () => LocaleFilter {
  const i18n = useI18n(handle)
  return () => createFilter(i18n().locale, read(options))
}

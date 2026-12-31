import '@umstack/core/css/locale'
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  InjectionToken,
  input,
  signal,
  type Provider,
  type Signal,
} from '@angular/core'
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

type ReactiveInput<T> = T | (() => T)

function resolveInput<T>(value: ReactiveInput<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

/** Hierarchical Angular DI token supplying the active `I18nContextValue` signal. */
export const I18N_CONTEXT = new InjectionToken<Signal<I18nContextValue>>('um-i18n-context')

/**
 * Provide localization configuration at the application, route, or component injector level.
 * Supports nesting (inherits parent `locales` and merges overrides) and reactive signal configs.
 */
export function provideUmI18n(config: ReactiveInput<I18nConfig>): Provider {
  return {
    provide: I18N_CONTEXT,
    useFactory: () => {
      const parent = inject(I18N_CONTEXT, { optional: true, skipSelf: true })
      return computed(() => createI18nContext(resolveInput(config), parent?.()))
    },
  }
}

/**
 * Standalone Angular component that scopes language, direction, locale dictionaries, and message overrides
 * for its subtree. Sets `lang` and `dir` on its `display: contents` host and supports live nesting.
 */
@Component({
  selector: 'um-i18n-provider',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-um-locale': '',
    '[attr.lang]': 'context().locale',
    '[attr.dir]': 'context().direction',
  },
  providers: [
    {
      provide: I18N_CONTEXT,
      useFactory: () => inject(UmI18nProvider).context,
    },
  ],
  template: '<ng-content />',
})
export class UmI18nProvider {
  readonly locale = input<string | undefined>(undefined)
  readonly direction = input<TextDirection | undefined>(undefined)
  readonly locales = input<LocaleInput | undefined>(undefined)
  readonly messages = input<Readonly<PartialLocalizedMessages> | undefined>(undefined)

  private readonly parent = inject(I18N_CONTEXT, { optional: true, skipSelf: true })

  readonly context: Signal<I18nContextValue> = computed(() =>
    createI18nContext({
      locale: this.locale(),
      direction: this.direction(),
      locales: this.locales(),
      messages: this.messages(),
    }, this.parent?.()),
  )
}

/**
 * Inject the active localization context signal.
 * Without a provider, follows the nearest `lang` attribute and then browser language on the client
 * while staying `'en'` during SSR to avoid hydration mismatch.
 */
export function injectI18n(): Signal<I18nContextValue> {
  const provided = inject(I18N_CONTEXT, { optional: true })
  if (provided) return provided

  const hostRef = inject(ElementRef<Element>, { optional: true })
  const destroyRef = inject(DestroyRef)
  const fallback = signal<LocaleInfo>({ locale: 'en', direction: 'ltr' })
  let stop: (() => void) | undefined

  afterNextRender(() => {
    const el = hostRef?.nativeElement instanceof Element ? hostRef.nativeElement : undefined
    fallback.set(resolveDefaultLocale(el))
    stop = observeDocumentLocale(next => fallback.set(next), el)
  })
  destroyRef.onDestroy(() => {
    stop?.()
    stop = undefined
  })

  return computed(() => {
    const info = fallback()
    return defaultI18nContext(info.locale, info.direction)
  })
}

/** Inject the active `{ locale, direction }` signal. */
export function injectLocale(): Signal<LocaleInfo> {
  const i18n = injectI18n()
  return computed(() => ({ locale: i18n().locale, direction: i18n().direction }))
}

/** Inject a cached `Intl.DateTimeFormat` signal for the current locale. */
export function injectDateFormatter(
  options?: ReactiveInput<Intl.DateTimeFormatOptions | undefined>,
): Signal<Intl.DateTimeFormat> {
  const i18n = injectI18n()
  return computed(() => getDateFormatter(i18n().locale, resolveInput(options)))
}

/** Inject a cached `Intl.NumberFormat` signal for the current locale. */
export function injectNumberFormatter(
  options?: ReactiveInput<Intl.NumberFormatOptions | undefined>,
): Signal<Intl.NumberFormat> {
  const i18n = injectI18n()
  return computed(() => getNumberFormatter(i18n().locale, resolveInput(options)))
}

/** Inject a cached `Intl.ListFormat` signal for the current locale. */
export function injectListFormatter(
  options?: ReactiveInput<Intl.ListFormatOptions | undefined>,
): Signal<Intl.ListFormat> {
  const i18n = injectI18n()
  return computed(() => getListFormatter(i18n().locale, resolveInput(options)))
}

/** Inject a cached `Intl.RelativeTimeFormat` signal for the current locale. */
export function injectRelativeTimeFormatter(
  options?: ReactiveInput<Intl.RelativeTimeFormatOptions | undefined>,
): Signal<Intl.RelativeTimeFormat> {
  const i18n = injectI18n()
  return computed(() => getRelativeTimeFormatter(i18n().locale, resolveInput(options)))
}

/** Inject a cached `Intl.Collator` signal for the current locale. */
export function injectCollator(
  options?: ReactiveInput<Intl.CollatorOptions | undefined>,
): Signal<Intl.Collator> {
  const i18n = injectI18n()
  return computed(() => getCollator(i18n().locale, resolveInput(options)))
}

/** Inject locale-aware `startsWith`, `endsWith`, and `contains` search matchers. */
export function injectFilter(
  options?: ReactiveInput<Intl.CollatorOptions | undefined>,
): Signal<LocaleFilter> {
  const i18n = injectI18n()
  return computed(() => createFilter(i18n().locale, resolveInput(options)))
}

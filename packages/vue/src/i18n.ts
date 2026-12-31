import '@umstack/core/css/locale'
import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  onMounted,
  onUnmounted,
  provide,
  ref,
  toValue,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
  type PropType,
} from 'vue'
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
}

export const i18nKey: InjectionKey<ComputedRef<I18nContextValue>> = Symbol('um-i18n')

/** Provide a reactive localization context to descendant Vue components. */
export function provideI18n(config: MaybeRefOrGetter<I18nConfig>): ComputedRef<I18nContextValue> {
  const parent = inject(i18nKey, null)
  const ctx = computed(() => createI18nContext(toValue(config), parent?.value))
  provide(i18nKey, ctx)
  return ctx
}

/** Component wrapper that provides a reactive localization context to its subtree. */
export const I18nProvider = defineComponent({
  name: 'I18nProvider',
  props: {
    locale: { type: String, default: undefined },
    direction: { type: String as PropType<TextDirection>, default: undefined },
    locales: { type: [Object, Array] as PropType<LocaleInput>, default: undefined },
    messages: { type: Object as PropType<Readonly<PartialLocalizedMessages>>, default: undefined },
    wrapper: { type: Boolean, default: true },
  },
  setup(props, { slots }) {
    const ctx = provideI18n(() => ({
      locale: props.locale,
      direction: props.direction,
      locales: props.locales,
      messages: props.messages,
    }))
    return () => {
      if (props.wrapper === false) return slots.default?.()
      return h(
        'div',
        { 'data-um-locale': '', lang: ctx.value.locale, dir: ctx.value.direction },
        slots.default?.(),
      )
    }
  },
})

/** Access the active localization context as a `ComputedRef`. */
export function useI18n(): ComputedRef<I18nContextValue> {
  const provided = inject(i18nKey, null)
  if (provided) return provided

  const fallback = ref<LocaleInfo>({ locale: 'en', direction: 'ltr' })
  const instance = getCurrentInstance()
  if (instance) {
    let stop: (() => void) | undefined
    onMounted(() => {
      const el = instance.vnode.el instanceof Element ? instance.vnode.el : undefined
      fallback.value = resolveDefaultLocale(el)
      stop = observeDocumentLocale(next => {
        fallback.value = next
      }, el)
    })
    onUnmounted(() => {
      stop?.()
      stop = undefined
    })
  }
  return computed(() => defaultI18nContext(fallback.value.locale, fallback.value.direction))
}

/** Return the active `{ locale, direction }` as a `ComputedRef`. */
export function useLocale(): ComputedRef<LocaleInfo> {
  const i18n = useI18n()
  return computed(() => ({ locale: i18n.value.locale, direction: i18n.value.direction }))
}

/** Return a cached `Intl.DateTimeFormat` for the current locale. */
export function useDateFormatter(
  options?: MaybeRefOrGetter<Intl.DateTimeFormatOptions | undefined>,
): ComputedRef<Intl.DateTimeFormat> {
  const i18n = useI18n()
  return computed(() => getDateFormatter(i18n.value.locale, toValue(options)))
}

/** Return a cached `Intl.NumberFormat` for the current locale. */
export function useNumberFormatter(
  options?: MaybeRefOrGetter<Intl.NumberFormatOptions | undefined>,
): ComputedRef<Intl.NumberFormat> {
  const i18n = useI18n()
  return computed(() => getNumberFormatter(i18n.value.locale, toValue(options)))
}

/** Return a cached `Intl.ListFormat` for the current locale. */
export function useListFormatter(
  options?: MaybeRefOrGetter<Intl.ListFormatOptions | undefined>,
): ComputedRef<Intl.ListFormat> {
  const i18n = useI18n()
  return computed(() => getListFormatter(i18n.value.locale, toValue(options)))
}

/** Return a cached `Intl.RelativeTimeFormat` for the current locale. */
export function useRelativeTimeFormatter(
  options?: MaybeRefOrGetter<Intl.RelativeTimeFormatOptions | undefined>,
): ComputedRef<Intl.RelativeTimeFormat> {
  const i18n = useI18n()
  return computed(() => getRelativeTimeFormatter(i18n.value.locale, toValue(options)))
}

/** Return a cached `Intl.Collator` for the current locale. */
export function useCollator(
  options?: MaybeRefOrGetter<Intl.CollatorOptions | undefined>,
): ComputedRef<Intl.Collator> {
  const i18n = useI18n()
  return computed(() => getCollator(i18n.value.locale, toValue(options)))
}

/** Return locale-aware `startsWith`, `endsWith`, and `contains` search matchers. */
export function useFilter(
  options?: MaybeRefOrGetter<Intl.CollatorOptions | undefined>,
): ComputedRef<LocaleFilter> {
  const i18n = useI18n()
  return computed(() => createFilter(i18n.value.locale, toValue(options)))
}

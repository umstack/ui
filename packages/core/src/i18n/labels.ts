import { defaultI18nContext, type I18nContextValue } from './context.js'

/** What a component uses when it gets no localization context: English, without a provider. */
export const englishI18n = /* @__PURE__ */ defaultI18nContext()

/**
 * The locale for names, numbers and dates: the own `locale` of the component, or that of the provider. Without a
 * provider the component keeps its own default, so a page that has none looks as before.
 */
export function pageLocale(locale: string | undefined, i18n: I18nContextValue | undefined): string | undefined {
  return locale || !i18n || !i18n.hasProvider ? locale : i18n.locale
}

/**
 * Turns the label table of a component into `(labels, i18n) => table`: texts in the language of the page, or in English
 * without a provider, with the labels of the app on top. The table of one language is built once.
 */
export function labelTable<T extends object>(
  build: (i18n: I18nContextValue) => T,
): (labels?: Partial<T>, i18n?: I18nContextValue) => T {
  const tables = new WeakMap<I18nContextValue, T>()
  return (labels, i18n = englishI18n) => {
    let table = tables.get(i18n)
    if (!table) tables.set(i18n, table = build(i18n))
    return { ...table, ...labels }
  }
}

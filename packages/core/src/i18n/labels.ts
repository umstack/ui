import { defaultI18nContext, type I18nContextValue } from './context.js'

const english = /* @__PURE__ */ defaultI18nContext()

/**
 * Turns the label table of a component into `(labels, i18n) => table`: texts in the language of the page, or in English
 * without a provider, with the labels of the app on top. The table of one language is built once.
 */
export function labelTable<T extends object>(
  build: (i18n: I18nContextValue) => T,
): (labels?: Partial<T>, i18n?: I18nContextValue) => T {
  const tables = new WeakMap<I18nContextValue, T>()
  return (labels, i18n = english) => {
    let table = tables.get(i18n)
    if (!table) tables.set(i18n, table = build(i18n))
    return { ...table, ...labels }
  }
}

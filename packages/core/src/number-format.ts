/** Server and browser languages differ, so components without a `locale` use one fixed language and hydration matches. */
export const DEFAULT_LOCALE = 'en-US'

/** Creates a number format. An unknown language falls back to English instead of breaking the page. */
export function createNumberFormat(locale: string | undefined, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  try {
    return new Intl.NumberFormat(locale || DEFAULT_LOCALE, options)
  } catch {
    return new Intl.NumberFormat(DEFAULT_LOCALE, options)
  }
}

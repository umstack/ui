export type PluralCategory = Intl.LDMLPluralRule

/**
 * Forms keyed by CLDR plural category (`zero`, `one`, `two`, `few`, `many`, `other`).
 * Entries may be bare nouns (`"файл"`, `"файли"`, `"файлів"`) or templates containing `{count}`.
 */
export type PluralForms = Partial<Record<PluralCategory, string>> & {
  other: string
}

export interface PluralizeOptions {
  /** BCP 47 locale tag, such as `'uk'`, `'en'`, `'pl'`, `'de'`. Defaults to the runtime locale. */
  locale?: string
  /** `'cardinal'` (1 файл, 2 файли, 5 файлів) or `'ordinal'` (1st, 2nd, 3rd). Defaults to `'cardinal'`. */
  type?: Intl.PluralRuleType
  /** Format the number with `Intl.NumberFormat`. Defaults to `true`. */
  formatNumber?: boolean
  /** Options forwarded to `Intl.NumberFormat` when `formatNumber` is enabled. */
  numberFormatOptions?: Intl.NumberFormatOptions
}

const maxCacheEntries = 64
/** `Intl.PluralRules` rounds to three decimal places unless told otherwise. */
const unrounded: Intl.NumberFormatOptions = { maximumFractionDigits: 20 }
const pluralRulesCache = new Map<string, Intl.PluralRules>()
const numberFormatCache = new Map<string, Intl.NumberFormat>()

function getPluralRules(
  locale: string | undefined,
  type: Intl.PluralRuleType,
  digits?: Intl.NumberFormatOptions,
): Intl.PluralRules {
  if (digits) return new Intl.PluralRules(locale, { ...digits, type })
  const key = `${locale ?? ''}|${type}`
  let rules = pluralRulesCache.get(key)
  if (!rules) {
    if (pluralRulesCache.size >= maxCacheEntries) pluralRulesCache.clear()
    rules = new Intl.PluralRules(locale, { type })
    pluralRulesCache.set(key, rules)
  }
  return rules
}

function getNumberFormat(locale: string | undefined, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  if (!options) {
    const key = locale ?? ''
    let format = numberFormatCache.get(key)
    if (!format) {
      if (numberFormatCache.size >= maxCacheEntries) numberFormatCache.clear()
      format = new Intl.NumberFormat(locale)
      numberFormatCache.set(key, format)
    }
    return format
  }
  return new Intl.NumberFormat(locale, options)
}

/**
 * Chooses the CLDR plural form for `count` using `Intl.PluralRules`.
 * If `count === 0` and `forms.zero` is provided, `forms.zero` takes precedence even in locales
 * where `Intl.PluralRules` classifies `0` as `many` or `other`.
 */
export function selectPluralForm(
  count: number,
  forms: PluralForms,
  locale?: string,
  type: Intl.PluralRuleType = 'cardinal',
): string {
  return chooseForm(count, forms, getPluralRules(locale, type))
}

function chooseForm(count: number, forms: PluralForms, rules: Intl.PluralRules): string {
  if (count === 0 && forms.zero !== undefined) return forms.zero
  return forms[rules.select(count)] ?? forms.other
}

/**
 * Formats a count with its locale-correct plural form built on `Intl.PluralRules`.
 * The form belongs to the number as it is shown, so `1.4` rounded to `1` reads `1 файл`.
 *
 * Examples:
 * - `formatPlural(1, { one: 'файл', few: 'файли', many: 'файлів', other: 'файла' }, { locale: 'uk' })` → `'1 файл'`
 * - `formatPlural(2, { one: 'файл', few: 'файли', many: 'файлів', other: 'файла' }, { locale: 'uk' })` → `'2 файли'`
 * - `formatPlural(5, { one: 'файл', few: 'файли', many: 'файлів', other: 'файла' }, { locale: 'uk' })` → `'5 файлів'`
 */
export function formatPlural(count: number, forms: PluralForms, options: PluralizeOptions = {}): string {
  const { locale, type = 'cardinal', formatNumber = true, numberFormatOptions } = options
  const digits = formatNumber ? numberFormatOptions : unrounded
  const template = chooseForm(count, forms, getPluralRules(locale, type, digits))
  const formattedCount = formatNumber
    ? getNumberFormat(locale, numberFormatOptions).format(count)
    : String(count)
  if (template.includes('{count}')) {
    return template.replaceAll('{count}', () => formattedCount)
  }
  if (count === 0 && forms.zero !== undefined) {
    return template
  }
  return `${formattedCount} ${template}`
}

/** Creates a locale-bound plural formatter for repeated use across a module or component. */
export function createPluralizer(
  locale?: string,
  options: Omit<PluralizeOptions, 'locale'> = {},
): (count: number, forms: PluralForms) => string {
  return (count, forms) => formatPlural(count, forms, { ...options, locale })
}

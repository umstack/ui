import {
  CatalogPickerState,
  connectCatalogPicker,
  orderPreferredItems,
  syncCatalogPicker,
} from './catalog-picker.js'
import type {
  CatalogPickerBinding,
  CatalogPickerConfig,
  CatalogPickerItem,
  CatalogPickerLabels,
  CatalogPickerOptions,
  CatalogPickerView,
} from './catalog-picker.js'
import { currencyDigits } from './money.js'

/** Active ISO 4217 currency codes fallback kept as one compact literal for tree-shaking. */
const defaultCurrencyData = 'UAH USD EUR GBP PLN CHF CZK HUF RON BGN SEK NOK DKK ISK TRY CAD AUD NZD JPY CNY HKD SGD KRW INR BRL MXN ARS CLP COP PEN ZAR EGP AED SAR ILS QAR KWD BHD OMR JOD THB VND IDR MYR PHP TWD GEL AMD AZN KZT UZS MDL RSD BAM MKD ALL'

const currencyAliases: Readonly<Record<string, readonly string[]>> = {
  UAH: ['грн', 'гривня', 'гривні', 'гривень', 'hryvnia', 'hrn'],
  USD: ['dollar', 'долар', 'бакс', 'us dollar'],
  EUR: ['euro', 'євро'],
  GBP: ['pound', 'sterling', 'фунт'],
  PLN: ['zloty', 'злотий', 'злоті'],
  CHF: ['franc', 'франк'],
  JPY: ['yen', 'єна', 'йєна'],
  CNY: ['yuan', 'renminbi', 'юань'],
  CZK: ['koruna', 'крона'],
}

export type CurrencyPickerLabels = CatalogPickerLabels
export type CurrencyPickerItem = CatalogPickerItem
export type CurrencyPickerView = CatalogPickerView
export type CurrencyPickerBinding = CatalogPickerBinding

export interface CurrencyPickerOptions extends CatalogPickerOptions {
  /** ISO 4217 codes to offer. Defaults to supported/active world currencies. */
  currencies?: readonly string[]
  /** Currency codes pinned to the top of the unfiltered list (e.g. `['UAH', 'USD', 'EUR']`). */
  preferred?: readonly string[]
  /** Show the narrow currency symbol badge (such as `₴`, `$`, `€`). Defaults to `true`. */
  showSymbol?: boolean
  /** Show the three-letter ISO 4217 code beside each currency. Defaults to `true`. */
  showCode?: boolean
}

const defaultCurrencyLabels: CurrencyPickerLabels = {
  field: 'Currency',
  placeholder: 'Choose a currency',
  search: 'Search currencies',
  clear: 'Clear currency',
  empty: 'No currencies found.',
  results: count => `${count} ${count === 1 ? 'currency' : 'currencies'} available.`,
  required: 'Choose a currency.',
  invalid: 'Choose a valid currency.',
}

let allCurrenciesCache: readonly string[] | undefined

/** Returns the built-in active ISO 4217 currency codes. */
export function currencyCodes(): readonly string[] {
  if (allCurrenciesCache) return allCurrenciesCache
  const intlWithSupported = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
  let codes: string[]
  try {
    const supported = intlWithSupported.supportedValuesOf?.('currency')
    codes = supported?.length ? supported : defaultCurrencyData.split(' ')
  } catch {
    codes = defaultCurrencyData.split(' ')
  }
  allCurrenciesCache = codes
  return codes
}

/** Extracts the narrow symbol for an ISO 4217 currency code (e.g. `UAH` -> `₴`, `USD` -> `$`). */
export function currencySymbol(code: string, locale = 'en'): string {
  const upper = code.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(upper)) return upper
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: upper,
      currencyDisplay: 'narrowSymbol',
      maximumFractionDigits: currencyDigits(upper),
    }).formatToParts(0)
    return parts.find(part => part.type === 'currency')?.value ?? upper
  } catch {
    return upper
  }
}

function currencyName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale, 'en'], { type: 'currency' }).of(code) ?? code
  } catch {
    return code
  }
}

/** Builds localized, sorted currency picker items with symbols and ISO codes. */
export function listCurrencies(
  options: Pick<CurrencyPickerOptions, 'currencies' | 'preferred' | 'locale' | 'showSymbol' | 'showCode'> = {},
): CurrencyPickerItem[] {
  const locale = options.locale ?? 'en'
  const showSymbol = options.showSymbol !== false
  const showCode = options.showCode !== false
  const rawList = options.currencies?.length ? options.currencies : currencyCodes()

  const seen = new Set<string>()
  const codes: string[] = []
  for (const raw of rawList) {
    const code = raw.trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(code) || seen.has(code)) continue
    seen.add(code)
    codes.push(code)
  }

  const collator = new Intl.Collator([locale, 'en'])
  const items: CurrencyPickerItem[] = codes
    .map(code => {
      const name = currencyName(code, locale)
      const english = currencyName(code, 'en')
      const symbol = currencySymbol(code, locale)
      return {
        value: code,
        label: name,
        badge: showSymbol ? symbol : undefined,
        trailing: showCode ? code : undefined,
        trailingDir: 'ltr' as const,
        keywords: [code, symbol, english, ...(currencyAliases[code] ?? [])],
      }
    })
    .sort((a, b) => collator.compare(a.label, b.label))

  return orderPreferredItems(items, options.preferred, value => value.trim().toUpperCase())
}

export const currencyPickerConfig: CatalogPickerConfig<CurrencyPickerOptions> = {
  prefix: 'currency-picker',
  defaultLabels: defaultCurrencyLabels,
  resolveItems: options => listCurrencies(options),
  normalizeValue: raw => raw.trim().toUpperCase(),
}

/** Creates a `CatalogPickerState` configured for ISO 4217 currencies. */
export function createCurrencyPickerState(id: string, options: CurrencyPickerOptions = {}): CatalogPickerState<CurrencyPickerOptions> {
  return new CatalogPickerState(id, currencyPickerConfig, options)
}

export { connectCatalogPicker as connectCurrencyPicker, syncCatalogPicker as syncCurrencyPicker }

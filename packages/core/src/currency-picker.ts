import {
  CatalogPickerState,
  catalogName,
  catalogOrder,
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
import { labelTable } from './i18n/labels.js'
import { currencyDigits } from './money.js'

/**
 * Active ISO 4217 currencies in 2026, without funds and metals. The browser's own list is not used: it still has
 * withdrawn currencies, such as HRK and BGN, and misses new ones, such as XCG.
 */
const currencyData = 'AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XCG XOF XPF YER ZAR ZMW ZWG'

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

const currencyPickerLabels = /* @__PURE__ */ labelTable<CurrencyPickerLabels>(({ t }) => ({
  field: t('currencyPicker.field', 'Currency'),
  placeholder: t('currencyPicker.placeholder', 'Choose a currency'),
  search: t('currencyPicker.search', 'Search currencies'),
  clear: t('currencyPicker.clear', 'Clear currency'),
  empty: t('currencyPicker.empty', 'No currencies found.'),
  results: count => t('currencyPicker.results', { one: '{count} currency available.', other: '{count} currencies available.' }, { count }),
  required: t('currencyPicker.required', 'Choose a currency.'),
}))

const allCurrencies: readonly string[] = /* @__PURE__ */ currencyData.split(' ')

/** Returns the built-in active ISO 4217 currency codes. */
export function currencyCodes(): readonly string[] {
  return allCurrencies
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

const standardCode = (code: string) => code.trim().toUpperCase()

type CurrencyListOptions = Pick<CurrencyPickerOptions, 'currencies' | 'preferred' | 'locale' | 'showSymbol' | 'showCode'>

function currencyItem(code: string, { locale = 'en', showSymbol = true, showCode = true }: CurrencyListOptions): CurrencyPickerItem | undefined {
  const label = catalogName('currency', code, locale)
  // A browser that is older than the currency has no name for it.
  if (!label && !allCurrencies.includes(code)) return undefined
  const symbol = currencySymbol(code, locale)
  return {
    value: code,
    label: label ?? code,
    badge: showSymbol ? symbol : undefined,
    trailing: showCode ? code : undefined,
    trailingDir: 'ltr',
    keywords: [symbol, catalogName('currency', code, 'en') ?? code, ...(currencyAliases[code] ?? [])],
  }
}

/** Builds localized, sorted currency picker items with symbols and ISO codes. */
export function listCurrencies(options: CurrencyListOptions = {}): CurrencyPickerItem[] {
  const codes = new Set((options.currencies?.length ? options.currencies : allCurrencies).map(standardCode))
  const compare = catalogOrder(options.locale ?? 'en')
  const items = [...codes]
    .filter(code => /^[A-Z]{3}$/.test(code))
    .map(code => currencyItem(code, options) ?? { value: code, label: code })
    .sort((a, b) => compare(a.label, b.label))
  return orderPreferredItems(items, options.preferred, standardCode)
}

export const currencyPickerConfig: CatalogPickerConfig<CurrencyPickerOptions> = {
  prefix: 'currency-picker',
  defaultLabels: /* @__PURE__ */ currencyPickerLabels(),
  localizedLabels: currencyPickerLabels,
  resolveItems: listCurrencies,
  describe: currencyItem,
  listOptions: ['currencies', 'preferred', 'locale', 'showSymbol', 'showCode'],
  normalizeValue: raw => /^[A-Z]{3}$/.test(standardCode(raw)) ? standardCode(raw) : raw,
}

/** Creates a `CatalogPickerState` configured for ISO 4217 currencies. */
export function createCurrencyPickerState(id: string, options: CurrencyPickerOptions = {}): CatalogPickerState<CurrencyPickerOptions> {
  return new CatalogPickerState(id, currencyPickerConfig, options)
}

export { connectCatalogPicker as connectCurrencyPicker, syncCatalogPicker as syncCurrencyPicker }

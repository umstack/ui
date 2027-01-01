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

/** ISO 3166-1 alpha-2 country and territory codes, kept as one compact literal for tree-shaking. */
const isoCountryData = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'

const countryAliases: Readonly<Record<string, readonly string[]>> = {
  GB: ['uk', 'britain', 'great britain', 'england', 'великобританія', 'британія'],
  US: ['usa', 'united states', 'america', 'сша', 'америка'],
  UA: ['ukraine', 'україна', 'ua'],
  AE: ['uae', 'emirates', 'оае'],
  CZ: ['czechia', 'czech republic', 'чехія'],
  KR: ['south korea', 'korea', 'корея'],
  NL: ['holland', 'netherlands', 'голландія', 'нідерланди'],
  CH: ['switzerland', 'швейцарія'],
  DE: ['germany', 'deutschland', 'німеччина'],
  PL: ['poland', 'polska', 'польща'],
}

export type CountryPickerLabels = CatalogPickerLabels
export type CountryPickerItem = CatalogPickerItem
export type CountryPickerView = CatalogPickerView
export type CountryPickerBinding = CatalogPickerBinding

export interface CountryPickerOptions extends CatalogPickerOptions {
  /** ISO 3166-1 alpha-2 codes to offer. Defaults to all standard countries. */
  countries?: readonly string[]
  /** Country codes pinned to the top of the unfiltered list (e.g. `['UA', 'PL', 'DE']`). */
  preferred?: readonly string[]
  /** Show the regional-indicator flag emoji before each country name. Defaults to `true`. */
  showFlags?: boolean
  /** Show the two-letter ISO code beside each country name. Defaults to `true`. */
  showCode?: boolean
}

const countryPickerLabels = /* @__PURE__ */ labelTable<CountryPickerLabels>(({ t }) => ({
  field: t('countryPicker.field', 'Country'),
  placeholder: t('countryPicker.placeholder', 'Choose a country'),
  search: t('countryPicker.search', 'Search countries'),
  clear: t('countryPicker.clear', 'Clear country'),
  empty: t('countryPicker.empty', 'No countries found.'),
  results: count => t('countryPicker.results', { one: '{count} country available.', other: '{count} countries available.' }, { count }),
  required: t('countryPicker.required', 'Choose a country.'),
}))

const allCodes: readonly string[] = /* @__PURE__ */ isoCountryData.split(' ')

/** Returns all built-in ISO 3166-1 alpha-2 country codes. */
export function countryCodes(): readonly string[] {
  return allCodes
}

/** Converts a two-letter ISO 3166-1 alpha-2 code (such as `UA`) into its regional-indicator flag (`🇺🇦`). */
export function countryFlag(code: string): string {
  const normalized = code.trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(normalized)) return ''
  return String.fromCodePoint(0x1f1e6 + normalized.charCodeAt(0) - 65, 0x1f1e6 + normalized.charCodeAt(1) - 65)
}

const standardCode = (code: string) => code.trim().toUpperCase()

type CountryListOptions = Pick<CountryPickerOptions, 'countries' | 'preferred' | 'locale' | 'showFlags' | 'showCode'>

function countryItem(code: string, { locale = 'en', showFlags = true, showCode = true }: CountryListOptions): CountryPickerItem {
  return {
    value: code,
    label: catalogName('region', code, locale) ?? code,
    badge: showFlags ? countryFlag(code) : undefined,
    trailing: showCode ? code : undefined,
    trailingDir: 'ltr',
    keywords: [catalogName('region', code, 'en') ?? code, ...(countryAliases[code] ?? [])],
  }
}

/** Builds localized, sorted country picker items for the given options. */
export function listCountries(options: CountryListOptions = {}): CountryPickerItem[] {
  const allowed = options.countries?.length ? new Set(options.countries.map(standardCode)) : undefined
  const compare = catalogOrder(options.locale ?? 'en')
  const items = allCodes
    .filter(code => !allowed || allowed.has(code))
    .map(code => countryItem(code, options))
    .sort((a, b) => compare(a.label, b.label))
  return orderPreferredItems(items, options.preferred, standardCode)
}

export const countryPickerConfig: CatalogPickerConfig<CountryPickerOptions> = {
  prefix: 'country-picker',
  defaultLabels: /* @__PURE__ */ countryPickerLabels(),
  localizedLabels: countryPickerLabels,
  resolveItems: listCountries,
  // A code outside the list, such as AN, may have a misleading name: browsers name one of its successors.
  describe: (value, options) => allCodes.includes(value) ? countryItem(value, options) : undefined,
  listOptions: ['countries', 'preferred', 'locale', 'showFlags', 'showCode'],
  normalizeValue: raw => allCodes.includes(standardCode(raw)) ? standardCode(raw) : raw,
}

/** Creates a `CatalogPickerState` configured for countries. */
export function createCountryPickerState(id: string, options: CountryPickerOptions = {}): CatalogPickerState<CountryPickerOptions> {
  return new CatalogPickerState(id, countryPickerConfig, options)
}

export { connectCatalogPicker as connectCountryPicker, syncCatalogPicker as syncCountryPicker }

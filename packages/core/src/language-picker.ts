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

/** Curated BCP-47 language codes kept as one compact literal for tree-shaking. */
const defaultLanguageData = 'uk en pl de fr es it pt nl cs sk ro hu bg hr sr sl lt lv et fi sv nb da is el tr he ar fa hi bn ur zh zh-Hans zh-Hant ja ko vi th id ms tl ka hy az kk uz ky tg tk mn be sw am af ca eu gl cy ga mt sq mk bs en-US en-GB pt-BR es-MX fr-CA pt-PT ne ta te mr gu kn ml pa si my km lo ps ku sd ug tt crh fil jv su ceb yo ig ha zu xh so rw sn mg nn lb fy gd br oc rm eo yi ht mi sm to qu gn bo dz as or'

export type LanguagePickerLabels = CatalogPickerLabels
export type LanguagePickerItem = CatalogPickerItem
export type LanguagePickerView = CatalogPickerView
export type LanguagePickerBinding = CatalogPickerBinding

export interface LanguagePickerOptions extends CatalogPickerOptions {
  /** BCP-47 language tags to offer. Defaults to a curated global set. */
  languages?: readonly string[]
  /** Language tags pinned to the top of the unfiltered list (e.g. `['uk', 'en', 'pl']`). */
  preferred?: readonly string[]
  /** Show each language's own native name (autonym) alongside the localized name. Defaults to `true`. */
  showNativeName?: boolean
  /** Show the BCP-47 tag beside each language. Defaults to `true`. */
  showCode?: boolean
}

const languagePickerLabels = /* @__PURE__ */ labelTable<LanguagePickerLabels>(({ t }) => ({
  field: t('languagePicker.field', 'Language'),
  placeholder: t('languagePicker.placeholder', 'Choose a language'),
  search: t('languagePicker.search', 'Search languages'),
  clear: t('languagePicker.clear', 'Clear language'),
  empty: t('languagePicker.empty', 'No languages found.'),
  results: count => t('languagePicker.results', { one: '{count} language available.', other: '{count} languages available.' }, { count }),
  required: t('languagePicker.required', 'Choose a language.'),
}))

const defaultLanguages: readonly string[] = /* @__PURE__ */ defaultLanguageData.split(' ')

/** Returns the built-in BCP-47 language tags. */
export function languageCodes(): readonly string[] {
  return defaultLanguages
}

/** Normalizes a BCP-47 language tag (e.g. `en_gb` -> `en-GB`, `UK` -> `uk`). */
export function normalizeLanguageTag(tag: string): string {
  const cleaned = tag.trim().replaceAll('_', '-')
  if (!cleaned) return ''
  try {
    return Intl.getCanonicalLocales(cleaned)[0] ?? cleaned
  } catch {
    return cleaned
  }
}

type LanguageListOptions = Pick<LanguagePickerOptions, 'languages' | 'preferred' | 'locale' | 'showNativeName' | 'showCode'>

function languageItem(code: string, { locale = 'en', showNativeName = true, showCode = true }: LanguageListOptions): LanguagePickerItem | undefined {
  const label = catalogName('language', code, locale)
  if (!label) return undefined
  const autonym = catalogName('language', code, code)
  const secondary = showNativeName && autonym && autonym.toLowerCase() !== label.toLowerCase() ? autonym : undefined
  return {
    value: code,
    label,
    secondary,
    secondaryLang: secondary ? code : undefined,
    trailing: showCode ? code : undefined,
    trailingDir: 'ltr',
    keywords: [catalogName('language', code, 'en') ?? code, ...(autonym ? [autonym] : [])],
  }
}

/** Builds localized, sorted language picker items with optional native autonyms. */
export function listLanguages(options: LanguageListOptions = {}): LanguagePickerItem[] {
  const codes = new Set((options.languages?.length ? options.languages : defaultLanguages).map(normalizeLanguageTag).filter(Boolean))
  const compare = catalogOrder(options.locale ?? 'en')
  const items = [...codes]
    .map(code => languageItem(code, options) ?? { value: code, label: code })
    .sort((a, b) => compare(a.label, b.label))
  return orderPreferredItems(items, options.preferred, normalizeLanguageTag)
}

export const languagePickerConfig: CatalogPickerConfig<LanguagePickerOptions> = {
  prefix: 'language-picker',
  defaultLabels: /* @__PURE__ */ languagePickerLabels(),
  localizedLabels: languagePickerLabels,
  resolveItems: listLanguages,
  describe: languageItem,
  listOptions: ['languages', 'preferred', 'locale', 'showNativeName', 'showCode'],
  normalizeValue: normalizeLanguageTag,
}

/** Creates a `CatalogPickerState` configured for languages. */
export function createLanguagePickerState(id: string, options: LanguagePickerOptions = {}): CatalogPickerState<LanguagePickerOptions> {
  return new CatalogPickerState(id, languagePickerConfig, options)
}

export { connectCatalogPicker as connectLanguagePicker, syncCatalogPicker as syncLanguagePicker }

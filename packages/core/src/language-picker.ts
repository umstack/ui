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

/** Curated BCP-47 language codes kept as one compact literal for tree-shaking. */
const defaultLanguageData = 'uk en pl de fr es it pt nl cs sk ro hu bg hr sr sl lt lv et fi sv nb da is el tr he ar fa hi bn ur zh zh-Hans zh-Hant ja ko vi th id ms tl ka hy az kk uz ky tg tk mn be sw am af ca eu gl cy ga mt sq mk bs en-US en-GB pt-BR es-MX fr-CA'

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

const defaultLanguageLabels: LanguagePickerLabels = {
  field: 'Language',
  placeholder: 'Choose a language',
  search: 'Search languages',
  clear: 'Clear language',
  empty: 'No languages found.',
  results: count => `${count} ${count === 1 ? 'language' : 'languages'} available.`,
  required: 'Choose a language.',
  invalid: 'Choose a valid language.',
}

let defaultLanguagesCache: readonly string[] | undefined

/** Returns the built-in BCP-47 language tags. */
export function languageCodes(): readonly string[] {
  return (defaultLanguagesCache ??= defaultLanguageData.split(' '))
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

function safeDisplayName(displayLocale: string, code: string): string | undefined {
  try {
    return new Intl.DisplayNames([displayLocale, 'en'], { type: 'language' }).of(code)
  } catch {
    return undefined
  }
}

function nativeLanguageName(code: string): string | undefined {
  try {
    return new Intl.DisplayNames([code], { type: 'language' }).of(code)
  } catch {
    return undefined
  }
}

/** Builds localized, sorted language picker items with optional native autonyms. */
export function listLanguages(
  options: Pick<LanguagePickerOptions, 'languages' | 'preferred' | 'locale' | 'showNativeName' | 'showCode'> = {},
): LanguagePickerItem[] {
  const locale = options.locale ?? 'en'
  const showNativeName = options.showNativeName !== false
  const showCode = options.showCode !== false
  const rawList = options.languages?.length ? options.languages : languageCodes()
  const unique: string[] = []
  const seen = new Set<string>()
  for (const tag of rawList) {
    const normalized = normalizeLanguageTag(tag)
    if (!normalized || seen.has(normalized)) continue
    seen.add(normalized)
    unique.push(normalized)
  }

  const collator = new Intl.Collator([locale, 'en'])
  const items: LanguagePickerItem[] = unique
    .map(code => {
      const name = safeDisplayName(locale, code) ?? code
      const english = safeDisplayName('en', code) ?? code
      const autonym = nativeLanguageName(code)
      const secondary = showNativeName && autonym && autonym.toLowerCase() !== name.toLowerCase() ? autonym : undefined
      return {
        value: code,
        label: name,
        secondary,
        secondaryLang: secondary ? code : undefined,
        trailing: showCode ? code : undefined,
        trailingDir: 'ltr' as const,
        keywords: [english, ...(autonym ? [autonym] : [])],
      }
    })
    .sort((a, b) => collator.compare(a.label, b.label))

  return orderPreferredItems(items, options.preferred, normalizeLanguageTag)
}

export const languagePickerConfig: CatalogPickerConfig<LanguagePickerOptions> = {
  prefix: 'language-picker',
  defaultLabels: defaultLanguageLabels,
  resolveItems: options => listLanguages(options),
  normalizeValue: (raw, items) => {
    const normalized = normalizeLanguageTag(raw)
    if (!normalized) return ''
    const exact = items.find(item => item.value.toLowerCase() === normalized.toLowerCase())
    return exact ? exact.value : normalized
  },
}

/** Creates a `CatalogPickerState` configured for languages. */
export function createLanguagePickerState(id: string, options: LanguagePickerOptions = {}): CatalogPickerState<LanguagePickerOptions> {
  return new CatalogPickerState(id, languagePickerConfig, options)
}

export { connectCatalogPicker as connectLanguagePicker, syncCatalogPicker as syncLanguagePicker }

import { normalizeLocale } from './locale.js'

export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

/** Pluralized message forms selected via `Intl.PluralRules`. */
export interface PluralMessage {
  readonly zero?: string
  readonly one?: string
  readonly two?: string
  readonly few?: string
  readonly many?: string
  readonly other: string
}

/** Strict plural forms required for languages such as Ukrainian and Polish. */
export interface SlavicPluralMessage extends PluralMessage {
  readonly one: string
  readonly few: string
  readonly many: string
  readonly other: string
}

export type MessageValue = string | PluralMessage
export type MessageParams = Readonly<Record<string, string | number>>

const pluralRulesCache = new Map<string, Intl.PluralRules>()
const MAX_CACHE = 100

/** Return a cached `Intl.PluralRules` instance for `locale`. */
export function getPluralRules(locale: string, type: Intl.PluralRuleType = 'cardinal'): Intl.PluralRules {
  const normalized = normalizeLocale(locale)
  const key = `${normalized}|${type}`
  let rules = pluralRulesCache.get(key)
  if (!rules) {
    if (pluralRulesCache.size >= MAX_CACHE) {
      const oldest = pluralRulesCache.keys().next().value
      if (oldest !== undefined) pluralRulesCache.delete(oldest)
    }
    rules = new Intl.PluralRules(normalized, { type })
    pluralRulesCache.set(key, rules)
  }
  return rules
}

/** Select the matching plural template for `count` using `Intl.PluralRules`. */
export function selectPluralForm(locale: string, count: number, forms: PluralMessage): string {
  const category = getPluralRules(locale).select(count) as PluralCategory
  return forms[category] ?? forms.other
}

/** Interpolate `{name}` placeholders and resolve `PluralMessage` forms via `Intl.PluralRules`. */
export function formatMessage(template: MessageValue, params?: MessageParams, locale = 'en'): string {
  const raw = typeof template === 'string'
    ? template
    : selectPluralForm(locale, typeof params?.count === 'number' ? params.count : Number(params?.count ?? 0), template)
  if (!params) return raw
  return raw.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = params[name]
    return value === undefined ? placeholder : String(value)
  })
}

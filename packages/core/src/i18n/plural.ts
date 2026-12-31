import { selectPluralForm, type PluralCategory } from '../plural.js'
import { normalizeLocale } from './locale.js'

export { selectPluralForm }
export type { PluralCategory }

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

/** Interpolate `{name}` placeholders and resolve `PluralMessage` forms via the shared `Intl.PluralRules` helper. */
export function formatMessage(template: MessageValue, params?: MessageParams, locale = 'en'): string {
  const raw = typeof template === 'string'
    ? template
    : selectPluralForm(
        typeof params?.count === 'number' ? params.count : Number(params?.count ?? 0),
        template,
        normalizeLocale(locale),
      )
  if (!params) return raw
  return raw.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = params[name]
    return value === undefined ? placeholder : String(value)
  })
}

import type { LocalizedMessages, MessageKey, PartialLocalizedMessages } from './keys.js'
import { getLocaleDirection, localeFallbackChain, normalizeLocale, type LocaleInfo, type TextDirection } from './locale.js'
import { formatMessage, type MessageParams } from './plural.js'

/** A language dictionary carrying a BCP 47 tag and its messages. */
export interface LocaleDictionary {
  readonly locale: string
  readonly messages: Readonly<PartialLocalizedMessages>
}

/** A complete language dictionary verified to include every `MessageKey`. */
export interface FullLocaleDictionary extends LocaleDictionary {
  readonly messages: Readonly<LocalizedMessages>
}

/** Accepted shapes for registering language dictionaries on a provider. */
export type LocaleInput =
  | LocaleDictionary
  | readonly LocaleDictionary[]
  | Readonly<Record<string, Readonly<PartialLocalizedMessages>>>

/** Configuration passed to any adapter's localization provider. */
export interface I18nConfig {
  locale?: string
  direction?: TextDirection
  locales?: LocaleInput
  messages?: Readonly<PartialLocalizedMessages>
}

/** Immutable localization context shared through framework providers. */
export interface I18nContextValue extends LocaleInfo {
  readonly hasProvider: boolean
  readonly locales: Readonly<Record<string, Readonly<PartialLocalizedMessages>>>
  readonly messages: Readonly<PartialLocalizedMessages>
  /** Resolve a localized message: app messages -> loaded locale dictionary -> English fallback. */
  t<K extends MessageKey>(key: K, fallback: LocalizedMessages[K], params?: MessageParams): string
  /** Look up an entry from app messages or loaded locale dictionaries without falling back to English. */
  raw<K extends MessageKey>(key: K): LocalizedMessages[K] | undefined
}

/** Define a complete, type-checked language pack. Missing keys fail compilation. */
export function defineLocale<T extends LocalizedMessages = LocalizedMessages>(
  locale: string,
  messages: T,
): FullLocaleDictionary {
  return { locale: normalizeLocale(locale), messages }
}

/** Define a partial language pack; unspecified keys automatically fall back to English. */
export function definePartialLocale(
  locale: string,
  messages: Readonly<PartialLocalizedMessages>,
): LocaleDictionary {
  return { locale: normalizeLocale(locale), messages }
}

function normalizeLocaleMap(
  input?: LocaleInput,
): Record<string, Readonly<PartialLocalizedMessages>> {
  const result: Record<string, Readonly<PartialLocalizedMessages>> = {}
  if (!input) return result
  if (Array.isArray(input)) {
    for (const entry of input) {
      result[normalizeLocale(entry.locale).toLowerCase()] = entry.messages
    }
    return result
  }
  if ('locale' in input && typeof input.locale === 'string' && 'messages' in input && input.messages && typeof input.messages === 'object') {
    const dict = input as LocaleDictionary
    result[normalizeLocale(dict.locale).toLowerCase()] = dict.messages
    return result
  }
  for (const [key, messages] of Object.entries(input as Record<string, Readonly<PartialLocalizedMessages>>)) {
    if (messages) result[normalizeLocale(key).toLowerCase()] = messages
  }
  return result
}

function mergeLocales(
  parent?: Readonly<Record<string, Readonly<PartialLocalizedMessages>>>,
  added?: LocaleInput,
): Readonly<Record<string, Readonly<PartialLocalizedMessages>>> {
  const incoming = normalizeLocaleMap(added)
  if (!parent) return incoming
  const merged: Record<string, Readonly<PartialLocalizedMessages>> = { ...parent }
  for (const [key, messages] of Object.entries(incoming)) {
    merged[key] = merged[key] ? { ...merged[key], ...messages } : messages
  }
  return merged
}

function makeContext(
  locale: string,
  direction: TextDirection,
  hasProvider: boolean,
  locales: Readonly<Record<string, Readonly<PartialLocalizedMessages>>>,
  messages: Readonly<PartialLocalizedMessages>,
): I18nContextValue {
  const chain = localeFallbackChain(locale)

  const raw = <K extends MessageKey>(key: K): LocalizedMessages[K] | undefined => {
    const appOverride = messages[key]
    if (appOverride !== undefined) return appOverride
    for (const tag of chain) {
      const entry = locales[tag]?.[key]
      if (entry !== undefined) return entry
    }
    return undefined
  }

  const t = <K extends MessageKey>(
    key: K,
    fallback: LocalizedMessages[K],
    params?: MessageParams,
  ): string => {
    const found = raw(key)
    // The fallback is English, and so are its plural forms: "21 new messages" on a Ukrainian page without a pack.
    return found === undefined ? formatMessage(fallback, params, 'en') : formatMessage(found, params, locale)
  }

  return Object.freeze({ locale, direction, hasProvider, locales, messages, t, raw })
}

/**
 * Create an immutable localization context from provider config and an optional parent context.
 * Pure function with zero shared global state (safe for concurrent SSR requests).
 */
export function createI18nContext(config?: I18nConfig, parent?: I18nContextValue): I18nContextValue {
  const localeChanged = config?.locale !== undefined && normalizeLocale(config.locale) !== parent?.locale
  const locale = config?.locale !== undefined
    ? normalizeLocale(config.locale)
    : parent?.locale ?? 'en'
  const direction = config?.direction
    ?? (config?.locale !== undefined ? getLocaleDirection(locale) : parent?.direction ?? getLocaleDirection(locale))
  const locales = mergeLocales(parent?.locales, config?.locales)
  // Keep parent app-level overrides when inheriting the same locale; reset them when switching language.
  const messages: Readonly<PartialLocalizedMessages> = localeChanged
    ? (config?.messages ?? {})
    : parent?.messages && config?.messages
      ? { ...parent.messages, ...config.messages }
      : (config?.messages ?? parent?.messages ?? {})
  return makeContext(locale, direction, true, locales, messages)
}

/** Create a default (no-provider) localization context for `locale` and optional `direction`. */
export function defaultI18nContext(
  locale = 'en',
  direction?: TextDirection,
): I18nContextValue {
  const normalized = normalizeLocale(locale)
  return makeContext(normalized, direction ?? getLocaleDirection(normalized), false, {}, {})
}

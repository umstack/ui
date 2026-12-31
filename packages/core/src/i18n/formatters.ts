import type { DayOfWeek } from '@internationalized/date'
import { createUkrainianCollator } from '../ukrainian-sort.js'
import { normalizeLocale } from './locale.js'

const MAX_CACHE = 200

function stableKey(locale: string, options?: object): string {
  if (!options) return locale
  const entries = Object.entries(options)
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return entries.length ? `${locale}|${JSON.stringify(entries)}` : locale
}

function cached<T>(cache: Map<string, T>, key: string, create: () => T): T {
  let instance = cache.get(key)
  if (!instance) {
    if (cache.size >= MAX_CACHE) {
      const oldest = cache.keys().next().value
      if (oldest !== undefined) cache.delete(oldest)
    }
    instance = create()
    cache.set(key, instance)
  }
  return instance
}

const dateFormatterCache = new Map<string, Intl.DateTimeFormat>()
const numberFormatterCache = new Map<string, Intl.NumberFormat>()
const listFormatterCache = new Map<string, Intl.ListFormat>()
const relativeTimeFormatterCache = new Map<string, Intl.RelativeTimeFormat>()
const collatorCache = new Map<string, Intl.Collator>()

/** Cached `Intl.DateTimeFormat` for `locale` and `options`. */
export function getDateFormatter(locale: string, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const normalized = normalizeLocale(locale)
  return cached(dateFormatterCache, stableKey(normalized, options), () => new Intl.DateTimeFormat(normalized, options))
}

/** Cached `Intl.NumberFormat` for `locale` and `options`. */
export function getNumberFormatter(locale: string, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const normalized = normalizeLocale(locale)
  return cached(numberFormatterCache, stableKey(normalized, options), () => new Intl.NumberFormat(normalized, options))
}

/** Cached `Intl.ListFormat` for `locale` and `options`. */
export function getListFormatter(locale: string, options?: Intl.ListFormatOptions): Intl.ListFormat {
  const normalized = normalizeLocale(locale)
  return cached(listFormatterCache, stableKey(normalized, options), () => new Intl.ListFormat(normalized, options))
}

/** Cached `Intl.RelativeTimeFormat` for `locale` and `options`. */
export function getRelativeTimeFormatter(
  locale: string,
  options?: Intl.RelativeTimeFormatOptions,
): Intl.RelativeTimeFormat {
  const normalized = normalizeLocale(locale)
  return cached(
    relativeTimeFormatterCache,
    stableKey(normalized, options),
    () => new Intl.RelativeTimeFormat(normalized, options),
  )
}

/** Cached `Intl.Collator` for `locale` and `options`. Uses official Ukrainian dictionary sorting for `uk` locales. */
export function getCollator(locale: string, options?: Intl.CollatorOptions): Intl.Collator {
  const normalized = normalizeLocale(locale)
  return cached(collatorCache, stableKey(normalized, options), () => {
    const base = new Intl.Collator(normalized, options)
    const lower = normalized.toLowerCase()
    const isUkrainian = lower === 'uk' || lower.startsWith('uk-')
    if (isUkrainian && options?.usage !== 'search' && options?.ignorePunctuation === undefined) {
      const compare = createUkrainianCollator({
        sensitivity: options?.sensitivity as 'base' | 'accent' | 'case' | 'variant' | undefined,
        numeric: options?.numeric ?? false,
      })
      return {
        compare,
        resolvedOptions: () => base.resolvedOptions(),
      }
    }
    return base
  })
}

/** Locale-aware substring matching built on `Intl.Collator`. */
export interface LocaleFilter {
  startsWith(string: string, substring: string): boolean
  endsWith(string: string, substring: string): boolean
  contains(string: string, substring: string): boolean
}

/** Create locale-aware `startsWith`, `endsWith`, and `contains` matchers backed by a cached `Intl.Collator`. */
export function createFilter(locale: string, options?: Intl.CollatorOptions): LocaleFilter {
  const collator = getCollator(locale, { usage: 'search', sensitivity: 'base', ...options })

  const startsWith = (text: string, substring: string): boolean => {
    if (substring.length === 0) return true
    const a = text.normalize('NFC')
    const b = substring.normalize('NFC')
    if (a.length === 0) return false
    if (b.length <= a.length && collator.compare(a.slice(0, b.length), b) === 0) return true
    // Handle multi-character collation equivalences (such as German ß/ss or ü/ue)
    let lo = 1
    let hi = a.length
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      const cmp = collator.compare(a.slice(0, mid), b)
      if (cmp === 0) return true
      if (cmp < 0) lo = mid + 1
      else hi = mid - 1
    }
    return false
  }

  const endsWith = (text: string, substring: string): boolean => {
    if (substring.length === 0) return true
    const a = text.normalize('NFC')
    const b = substring.normalize('NFC')
    if (a.length === 0) return false
    if (b.length <= a.length && collator.compare(a.slice(a.length - b.length), b) === 0) return true
    const minStart = Math.max(0, a.length - b.length * 2 - 2)
    for (let start = a.length - 1; start >= minStart; start--) {
      if (collator.compare(a.slice(start), b) === 0) return true
    }
    return false
  }

  const contains = (text: string, substring: string): boolean => {
    if (substring.length === 0) return true
    const a = text.normalize('NFC')
    const b = substring.normalize('NFC')
    if (a.length === 0) return false
    for (let i = 0; i < a.length; i++) {
      if (startsWith(a.slice(i), b)) return true
    }
    return false
  }

  return { startsWith, endsWith, contains }
}

/* ── Locale-aware number parsing & formatting ── */

interface NumberSymbols {
  decimal: string
  group: string
  minusSign: string
  plusSign: string
  percentSign: string
}

const numberSymbolsCache = new Map<string, NumberSymbols>()

function getNumberSymbols(locale: string): NumberSymbols {
  const normalized = normalizeLocale(locale)
  return cached(numberSymbolsCache, normalized, () => {
    const numParts = getNumberFormatter(normalized, { useGrouping: true }).formatToParts(-12345.6)
    const pctParts = getNumberFormatter(normalized, { style: 'percent' }).formatToParts(1)
    const find = (parts: Intl.NumberFormatPart[], type: string, fallback: string) =>
      parts.find(part => part.type === type)?.value ?? fallback
    return {
      decimal: find(numParts, 'decimal', '.'),
      group: find(numParts, 'group', ','),
      minusSign: find(numParts, 'minusSign', '-'),
      plusSign: '+',
      percentSign: find(pctParts, 'percentSign', '%'),
    }
  })
}

/** Convert any Unicode decimal digit (such as Arabic-Indic `٣` or Persian `۳`) into an ASCII digit `'0'`–`'9'`. */
export function toAsciiDigit(char: string): string {
  let code = char.codePointAt(0)!
  let digit = 0
  while (digit < 9 && /\p{Nd}/u.test(String.fromCodePoint(code - 1))) {
    code -= 1
    digit += 1
  }
  return String(digit)
}

/** Normalize bidi controls, minus variants, and Unicode decimal digits to ASCII digits. */
function normalizeNumericText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[^\P{Nd}\d]/gu, toAsciiDigit)
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .trim()
}

const spaceGroups = /[\s\u00a0\u202f\u2009']/g

/**
 * Parse a localized number string into a JavaScript `number`, or `NaN` if invalid.
 * Supports locale decimal/group separators (`.` / `,` / spaces / `٫` / `٬`),
 * Unicode numeral scripts (Arabic-Indic, Persian, Devanagari, etc.), and percent values.
 */
export function parseLocalizedNumber(
  text: string,
  locale = 'en',
  options?: Intl.NumberFormatOptions,
): number {
  const cleaned = normalizeNumericText(text)
  if (!cleaned) return Number.NaN

  const symbols = getNumberSymbols(locale)
  let work = cleaned

  const isPercent = options?.style === 'percent'
  const percentSign = normalizeNumericText(symbols.percentSign)
  let hasPercent = false
  if (work.includes('%') || (percentSign && work.includes(percentSign))) {
    if (!isPercent) return Number.NaN
    hasPercent = true
    work = work.replaceAll('%', '')
    if (percentSign) work = work.replaceAll(percentSign, '')
    work = work.trim()
  }

  // Handle localized minus sign if different from ASCII '-'
  const locMinus = normalizeNumericText(symbols.minusSign)
  if (locMinus && locMinus !== '-') work = work.replaceAll(locMinus, '-')

  // Extract leading or trailing sign (RTL locales may place minus after digits)
  let negative = false
  if (work.startsWith('-') || work.endsWith('-')) {
    if (work.startsWith('-') && work.endsWith('-')) return Number.NaN
    negative = true
    work = work.startsWith('-') ? work.slice(1).trim() : work.slice(0, -1).trim()
  } else if (work.startsWith('+') || work.endsWith('+')) {
    if (work.startsWith('+') && work.endsWith('+')) return Number.NaN
    work = work.startsWith('+') ? work.slice(1).trim() : work.slice(0, -1).trim()
  }

  if (!work) return Number.NaN

  // Normalize Arabic decimal/group separators before locale resolution
  work = work.replaceAll('٫', '.').replaceAll('٬', ',')

  const decimal = symbols.decimal === '٫' ? '.' : symbols.decimal
  const group = symbols.group === '٬' ? ',' : symbols.group
  const groupIsSpace = /\s/.test(group) || group === "'" || group === '’'

  // Strip whitespace grouping characters (NBSP, narrow NBSP, thin space, regular space, apostrophe)
  work = work.replace(spaceGroups, '')

  if (!work) return Number.NaN

  // Reject any characters other than ASCII digits, `.` and `,`
  if (!/^[0-9.,]+$/.test(work)) return Number.NaN

  // Resolve `.` and `,` according to locale
  let canonical: string
  if (decimal === ',') {
    // Locales like uk-UA, de-DE, pl-PL, fr-FR: comma is decimal; dot (if group === '.') is group
    const commaCount = (work.match(/,/g) ?? []).length
    const dotCount = (work.match(/\./g) ?? []).length
    if (commaCount > 1) return Number.NaN
    if (commaCount === 1) {
      const [intPart = '', fracPart = ''] = work.split(',')
      if (dotCount > 0) {
        if (group !== '.' && !groupIsSpace) return Number.NaN
        if (!/^\d{1,3}(?:\.\d{3})+$/.test(intPart)) return Number.NaN
      }
      canonical = `${intPart.replaceAll('.', '')}.${fracPart}`
    } else if (dotCount > 0) {
      if (group === '.') {
        // In German, "1.234" or "1.234.567" is grouped integer; "12.5" is treated as decimal fallback
        if (/^\d{1,3}(?:\.\d{3})+$/.test(work)) {
          canonical = work.replaceAll('.', '')
        } else if (dotCount === 1) {
          canonical = work
        } else {
          return Number.NaN
        }
      } else if (dotCount === 1) {
        // Users in space-grouping locales (e.g. uk, pl) often type '.' on numpad as decimal
        canonical = work
      } else {
        return Number.NaN
      }
    } else {
      canonical = work
    }
  } else {
    // Dot-decimal locales (en-US, ar-EG after ٫->., ja-JP, etc.): dot is decimal; comma is group
    const dotCount = (work.match(/\./g) ?? []).length
    const commaCount = (work.match(/,/g) ?? []).length
    if (dotCount > 1) return Number.NaN
    if (dotCount === 1) {
      const [intPart = '', fracPart = ''] = work.split('.')
      if (commaCount > 0) {
        // Validate standard grouping (3 digits, or Indian 2/3 digit grouping)
        if (!/^\d{1,3}(?:,\d{2,3})*,\d{3}$/.test(intPart)) return Number.NaN
      }
      canonical = `${intPart.replaceAll(',', '')}.${fracPart}`
    } else if (commaCount > 0) {
      if (group === ',') {
        if (/^\d{1,3}(?:,\d{2,3})*,\d{3}$/.test(work)) {
          canonical = work.replaceAll(',', '')
        } else {
          return Number.NaN
        }
      } else if (commaCount === 1) {
        canonical = work.replace(',', '.')
      } else {
        return Number.NaN
      }
    } else {
      canonical = work
    }
  }

  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(canonical)) return Number.NaN
  let value = Number(canonical)
  if (!Number.isFinite(value)) return Number.NaN
  if (negative && value !== 0) value = -value
  else if (negative && value === 0) value = -0
  if (isPercent && hasPercent) value /= 100
  return value
}

/** Whether `text` is a valid complete or in-progress numeric input in `locale`. */
export function isValidPartialNumber(
  text: string,
  locale = 'en',
  options?: Intl.NumberFormatOptions,
): boolean {
  const cleaned = normalizeNumericText(text)
  if (!cleaned || cleaned === '-' || cleaned === '+' || cleaned === '.' || cleaned === ',' || cleaned === '٫') {
    return true
  }
  const withoutTrailingSep = cleaned.replace(/[.,٫]+$/, '')
  if (!withoutTrailingSep || withoutTrailingSep === '-' || withoutTrailingSep === '+') return true
  return Number.isFinite(parseLocalizedNumber(withoutTrailingSep, locale, options))
}

/** Format a number using the cached `Intl.NumberFormat` for `locale`. */
export function formatLocalizedNumber(
  value: number,
  locale = 'en',
  options?: Intl.NumberFormatOptions,
): string {
  return getNumberFormatter(locale, options).format(value)
}

/* ── Week start day ──────────────────────────── */

const dayNames: readonly DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

/** First day of the week (`'sun'`–`'sat'`) for a BCP 47 locale tag. */
export function getFirstDayOfWeek(locale: string): DayOfWeek {
  const normalized = normalizeLocale(locale)
  try {
    const parsed = new Intl.Locale(normalized) as Intl.Locale & {
      getWeekInfo?: () => { firstDay?: number }
      weekInfo?: { firstDay?: number }
    }
    const info = parsed.getWeekInfo?.() ?? parsed.weekInfo
    const day = info?.firstDay
    if (day !== undefined && day >= 1 && day <= 7) {
      return dayNames[day === 7 ? 0 : day]!
    }
  } catch {
    // Fall through to Monday default
  }
  return 'mon'
}

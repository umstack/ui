import { dateLocale } from './date.js'

/**
 * ISO 4217 currencies that do not have two decimal places. `Intl` is not used for this:
 * engines report CLDR's cash habits instead, and differ between versions (IQD, for example).
 * Kept a plain literal: filling it in a loop would stay in the bundle of every component that imports core.
 */
const digitExceptions: Readonly<Record<string, number>> = {
  BIF: 0, CLP: 0, DJF: 0, GNF: 0, ISK: 0, JPY: 0, KMF: 0, KRW: 0, PYG: 0,
  RWF: 0, UGX: 0, UYI: 0, VND: 0, VUV: 0, XAF: 0, XOF: 0, XPF: 0,
  BHD: 3, IQD: 3, JOD: 3, KWD: 3, LYD: 3, OMR: 3, TND: 3,
  CLF: 4, UYW: 4,
}

/** Everyday abbreviations that `Intl` does not know. */
const currencyAliases: Readonly<Record<string, readonly string[]>> = {
  UAH: ['грн', 'гривня', 'гривні', 'гривень', 'hrn'],
}

/** Longer text is not an amount, and reading it digit by digit would only cost time. */
const maxTextLength = 100

/** Decimal places of an ISO 4217 currency: 2 for UAH, 0 for JPY, 3 for KWD. */
export function currencyDigits(currency: string): number {
  return digitExceptions[currency.toUpperCase()] ?? 2
}

/* ── Exact decimals ───────────────────────────── */

/** `units` × 10^-`scale`, so no amount ever passes through a floating point number. */
interface Decimal {
  units: bigint
  scale: number
}

function readDecimal(value: string | undefined): Decimal | undefined {
  const match = value === undefined ? null : /^([+-]?)(\d{1,40})(?:\.(\d{0,40}))?$/.exec(value.trim())
  if (!match) return
  const fraction = (match[3] ?? '').replace(/0+$/, '')
  const units = BigInt(match[2]! + fraction)
  return { units: match[1] === '-' ? -units : units, scale: fraction.length }
}

/** Units at another scale, or `undefined` when digits would be lost. */
function unitsAt(value: Decimal | undefined, scale: number): bigint | undefined {
  return value && value.scale <= scale ? value.units * 10n ** BigInt(scale - value.scale) : undefined
}

function writeUnits(units: bigint, scale: number): string {
  const digits = String(units < 0n ? -units : units).padStart(scale + 1, '0')
  const whole = digits.slice(0, digits.length - scale)
  return `${units < 0n ? '-' : ''}${whole}${scale ? `.${digits.slice(-scale)}` : ''}`
}

/** True when the text is a plain decimal such as `1234.5`, whatever the currency. */
export function isDecimal(value: string): boolean {
  return readDecimal(value) !== undefined
}

/** Compares two plain decimals exactly. Returns `undefined` when either is unreadable. */
export function compareDecimals(first: string | undefined, second: string | undefined): number | undefined {
  const [a, b] = [readDecimal(first), readDecimal(second)]
  if (!a || !b) return
  const scale = Math.max(a.scale, b.scale)
  const difference = unitsAt(a, scale)! - unitsAt(b, scale)!
  return difference < 0n ? -1 : difference > 0n ? 1 : 0
}

/** Shortest form of a plain decimal: `+01.50` is `1.5`. `undefined` when it is unreadable. */
export function normalizeDecimal(value: string): string | undefined {
  const decimal = readDecimal(value)
  return decimal && writeUnits(decimal.units, decimal.scale)
}

/** True when `value` is a whole number of steps away from `base`. Unreadable limits do not restrict anything. */
export function isDecimalStep(value: string, step: string | undefined, base = '0'): boolean {
  const [amount, size, start] = [readDecimal(value), readDecimal(step), readDecimal(base)]
  if (!amount || !size || !start || size.units <= 0n) return true
  const scale = Math.max(amount.scale, size.scale, start.scale)
  return (unitsAt(amount, scale)! - unitsAt(start, scale)!) % unitsAt(size, scale)! === 0n
}

/** Canonical amount (`1234.50`), or `undefined` when it is unreadable or has too many decimal places. */
export function normalizeMoney(value: string, currency: string): string | undefined {
  const digits = currencyDigits(currency)
  const units = unitsAt(readDecimal(value), digits)
  return units === undefined ? undefined : writeUnits(units, digits)
}

/** Minor units for a payment provider: `'1234.50'` in UAH is `123450n`. */
export function toMinorUnits(value: string, currency: string): bigint | undefined {
  return unitsAt(readDecimal(value), currencyDigits(currency))
}

/** The decimal string for minor units: `123450n` in UAH is `'1234.50'`. Throws for a fractional number. */
export function fromMinorUnits(units: bigint | number, currency: string): string {
  return writeUnits(BigInt(units), currencyDigits(currency))
}

export interface MoneyStepOptions {
  step?: string
  min?: string
  max?: string
}

/**
 * The exact counterpart of `stepNumberValue`: an empty value starts from `min` (or 0),
 * and the result is clamped to `min`/`max`.
 */
export function stepMoney(value: string, direction: 1 | -1, currency: string, options: MoneyStepOptions = {}): string {
  const digits = currencyDigits(currency)
  const units = (text: string | undefined) => unitsAt(readDecimal(text), digits)
  const [step, min, max] = [units(options.step), units(options.min), units(options.max)]
  const amount = step !== undefined && step > 0n ? step : 10n ** BigInt(digits)
  let next = (units(value) ?? min ?? 0n) + BigInt(direction) * amount
  if (min !== undefined && next < min) next = min
  if (max !== undefined && next > max) next = max
  return writeUnits(next, digits)
}

/* ── Formatting ───────────────────────────────── */

type MoneyStyle = 'number' | 'symbol' | 'narrowSymbol' | 'name'

const formatters = new Map<string, Intl.NumberFormat>()

/** `Intl` rejects anything that is not three letters, which an unfinished attribute can be. */
const isCurrencyCode = (currency: string) => /^[A-Z]{3}$/i.test(currency)

function formatter(locale: string, currency: string, style: MoneyStyle, digits: number): Intl.NumberFormat {
  const key = `${locale}|${currency}|${style}|${digits}`
  let format = formatters.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      ...(style !== 'number' && isCurrencyCode(currency) ? { style: 'currency', currency, currencyDisplay: style } : {}),
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
    formatters.set(key, format)
  }
  return format
}

/**
 * Formats a decimal string without converting it to a number first. Extra decimal places are shown, not rounded.
 * `number` leaves the currency out, and `name` spells it for a screen reader.
 */
export function formatMoney(value: string, currency: string, locale?: string, style: MoneyStyle = 'symbol'): string {
  const decimal = readDecimal(value)
  if (!decimal) return value
  const digits = Math.max(currencyDigits(currency), Math.min(decimal.scale, 20))
  // `Intl` reads decimal strings exactly; TypeScript's ES2022 library only lists numbers.
  const exact = writeUnits(decimal.units, decimal.scale) as unknown as number
  return formatter(dateLocale(locale), currency, style, digits).format(exact)
}

export interface CurrencyDisplay {
  symbol: string
  narrowSymbol: string
  /** Full name in the page's language, such as "Ukrainian Hryvnia". */
  name: string
  /** Side of the amount on which the language writes the symbol. */
  position: 'start' | 'end'
}

export function currencyDisplay(currency: string, locale?: string): CurrencyDisplay {
  if (!isCurrencyCode(currency)) return { symbol: currency, narrowSymbol: currency, name: currency, position: 'start' }
  const language = dateLocale(locale)
  const parts = formatter(language, currency, 'symbol', 0).formatToParts(1)
  const symbolOf = (list: Intl.NumberFormatPart[]) => list.find(part => part.type === 'currency')?.value ?? currency
  return {
    symbol: symbolOf(parts),
    narrowSymbol: symbolOf(formatter(language, currency, 'narrowSymbol', 0).formatToParts(1)),
    name: new Intl.DisplayNames([language], { type: 'currency' }).of(currency) ?? currency,
    position: parts.findIndex(part => part.type === 'currency') < parts.findIndex(part => part.type === 'integer') ? 'start' : 'end',
  }
}

/* ── Reading typed and pasted text ────────────── */

export interface ParseMoneyOptions {
  /** Currency of text that names none. */
  currency: string
  /** Other currencies the text may name. */
  currencies?: readonly string[]
  locale?: string
}

export type ParsedMoney =
  | { kind: 'empty' }
  | { kind: 'amount'; value: string; currency: string }
  /** Readable, but with more decimal places than the currency has. */
  | { kind: 'decimals'; currency: string }
  /** Names a currency, or carries a word, that is not accepted here. */
  | { kind: 'currency' }
  | { kind: 'invalid' }

interface MoneyText {
  negative: boolean
  /** ASCII digits with `.` and `,` only. */
  number: string
  /** Words and symbols found around the number. */
  tokens: string[]
}

/** Turns `٣` or `३` into `3`. Decimal digits of a script are always ten consecutive characters. */
function asciiDigit(character: string): string {
  let code = character.codePointAt(0)!
  let digit = 0
  while (digit < 9 && /\p{Nd}/u.test(String.fromCodePoint(code - 1))) {
    code -= 1
    digit += 1
  }
  return String(digit)
}

function plainText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[^\P{Nd}\d]/gu, asciiDigit)
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .trim()
}

const tokenKey = (text: string) => plainText(text).toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '')

/** Separates the sign, the number, and the words around it. Returns `undefined` when there is not exactly one number. */
export function splitMoney(text: string): MoneyText | undefined {
  if (text.length > maxTextLength) return
  const match = /^(\D*?)([.,]?\d(?:[\d\s.,'’]*[\d.,])?)(\D*)$/.exec(plainText(text))
  if (!match) return
  let [, before = '', number = '', after = ''] = match
  // "Rs.500": the dot belongs to the abbreviation.
  if (/\p{L}$/u.test(before)) number = number.replace(/^[.,]/, '')
  // Swiss prices write "5.-" for a whole amount.
  if (/[.,]$/.test(number)) after = after.replace(/^\s*-/, '')
  const accounting = before.includes('(') && after.includes(')')
  const signs = `${before}${after}`.match(/[-+]/g) ?? []
  if (signs.length + Number(accounting) > 1) return
  const tokens = [before, after].map(part => part.replace(accounting ? /[-+()]/g : /[-+]/g, '').trim()).filter(Boolean)
  return { negative: accounting || signs[0] === '-', number: number.replace(/[\s'’]/g, ''), tokens }
}

/** The locale's grouping mark when it is one of the two marks that can also mean a decimal point. */
export function groupMark(locale: string): string | undefined {
  const part = formatter(locale, '', 'number', 0).formatToParts(1234567).find(item => item.type === 'group')
  const mark = part && plainText(part.value)
  return mark === '.' || mark === ',' ? mark : undefined
}

/** The mark between whole and decimal digits in a language: `,` in Ukrainian and `.` in English. */
export function decimalMark(locale: string): string {
  return formatter(locale, '', 'number', 1).formatToParts(1.5).find(item => item.type === 'decimal')?.value ?? '.'
}

/**
 * Decides which marks group digits and which one is the decimal point, and returns a plain decimal.
 * A single `1,234` groups only where the language groups with a comma; elsewhere it stays a decimal,
 * so an extra digit is reported instead of making the amount a thousand times larger.
 */
function readSeparators(text: string, group: string | undefined, digits: number): string | undefined {
  const last = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','))
  if (last < 0) return text
  const mark = text[last]!
  const whole = text.slice(0, last)
  const after = text.length - last - 1
  const isGrouped = (value: string) => /^\d{1,3}(?:[.,]\d{2,3})*[.,]\d{3}$/.test(value)
  const join = (value: string) => value.replace(/[.,]/g, '')
  const decimal = () => `${join(whole) || '0'}.${text.slice(last + 1)}`

  if (!/[.,]/.test(whole)) {
    const groups = mark === group && last > 0 && (after >= 3 || after > digits)
    return groups ? join(text) : decimal()
  }
  const other = mark === '.' ? ',' : '.'
  if (!whole.includes(mark)) {
    // Both marks: the last one is the decimal point. Deleting a digit may leave uneven groups in the reader's own format.
    return isGrouped(whole) || other === group ? decimal() : undefined
  }
  if (whole.includes(other)) return
  return isGrouped(text) || (mark === group && (after === 3 || digits === 0)) ? join(text) : undefined
}

const currencyNames = new Map<string, ReadonlySet<string>>()

/** Everything a person may write for a currency: code, symbols, and names in the page's language and English. */
function namesOf(currency: string, locale: string): ReadonlySet<string> {
  const key = `${locale}|${currency}`
  let names = currencyNames.get(key)
  if (!names) {
    const found = [currency, ...(currencyAliases[currency] ?? [])]
    if (isCurrencyCode(currency)) {
      // British English writes foreign dollars as "US$" and "CA$".
      for (const language of [locale, 'en', 'en-GB']) {
        const { symbol, narrowSymbol, name } = currencyDisplay(currency, language)
        found.push(symbol, narrowSymbol, name)
        for (const amount of [1, 2, 5]) {
          const part = formatter(language, currency, 'name', 0).formatToParts(amount).find(item => item.type === 'currency')
          if (part) found.push(part.value)
        }
      }
    }
    names = new Set(found.map(tokenKey))
    currencyNames.set(key, names)
  }
  return names
}

/** Reads an amount as people type and paste it, in any common notation. */
export function parseMoney(text: string, options: ParseMoneyOptions): ParsedMoney {
  if (!text.trim()) return { kind: 'empty' }
  const parts = splitMoney(text)
  if (!parts) return { kind: 'invalid' }
  const locale = dateLocale(options.locale)
  const tokens = parts.tokens.map(tokenKey)
  const currency = [options.currency, ...(options.currencies ?? [])]
    .find(candidate => tokens.every(token => namesOf(candidate, locale).has(token)))
  if (currency === undefined) return { kind: 'currency' }
  const plain = readSeparators(parts.number, groupMark(locale), currencyDigits(currency))
  if (plain === undefined || !isDecimal(plain)) return { kind: 'invalid' }
  const value = normalizeMoney(`${parts.negative ? '-' : ''}${plain}`, currency)
  return value === undefined ? { kind: 'decimals', currency } : { kind: 'amount', value, currency }
}

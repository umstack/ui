export type AmountInWordsLocale = 'uk' | 'en'
export type AmountInWordsCurrency = 'UAH' | 'USD' | 'EUR'

export interface AmountInWordsOptions {
  /** Output language: `'uk'`, `'en'`, or a regional tag such as `'uk-UA'`. Defaults to `'uk'`. */
  locale?: AmountInWordsLocale | `${AmountInWordsLocale}-${string}`
  /** Contract currency (`'UAH'`, `'USD'`, `'EUR'`). Defaults to `'UAH'`. */
  currency?: AmountInWordsCurrency
  /**
   * How to format minor units (kopiyky / cents).
   * - `'words'` (default): writes minor units in words (`"п’ятдесят копійок"`, `"fifty cents"`).
   * - `'digits'`: writes 2-digit accounting format (`"50 копійок"`, `"00 копійок"`, `"50 cents"`).
   */
  minorFormat?: 'words' | 'digits'
  /** Include zero minor units when `minorFormat` is `'words'` (e.g. `"сто гривень нуль копійок"`). Defaults to `false`. */
  includeZeroMinor?: boolean
  /** Include zero major units when only minor units are non-zero (e.g. `"нуль гривень п’ятдесят копійок"`). Defaults to `false` in `'words'` mode, `true` in `'digits'` mode. */
  includeZeroMajor?: boolean
  /** Capitalize the first character of the resulting phrase. Defaults to `false`. */
  capitalize?: boolean
}

type UkrainianGender = 'masculine' | 'feminine'
type UkrainianForms = readonly [one: string, few: string, many: string]
type EnglishForms = readonly [one: string, other: string]

interface ParsedExactAmount {
  negative: boolean
  major: bigint
  minor: number
}

/** Above 2^45 (~35.18 trillion), IEEE-754 double ULP exceeds 0.01 and drops kopiyky/cents. */
const maxSafeFractionalNumber = 35_184_372_088_832
/** Maximum supported whole amount: 999 trillion (covers thousands, millions, billions, trillions). */
const maxMajorAmount = 999_999_999_999_999n

const decimalStringPattern = /^([+-]?)(?:\d+|\d{1,3}(?:[\s\u00a0\u202f]\d{3})+)(?:[.,](\d+))?$/

function parseExactAmount(input: string | number | bigint): ParsedExactAmount {
  if (typeof input === 'bigint') {
    const negative = input < 0n
    const major = negative ? -input : input
    if (major > maxMajorAmount) {
      throw new RangeError(`Amount ${input} exceeds the maximum supported value (999,999,999,999,999.99).`)
    }
    return { negative: negative && major > 0n, major, minor: 0 }
  }

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) {
      throw new RangeError('Amount must be a finite number.')
    }
    if (Number.isInteger(input)) {
      if (!Number.isSafeInteger(input)) {
        throw new RangeError('Numeric amount loses integer precision; pass an exact decimal string or bigint.')
      }
      const negative = input < 0
      const major = BigInt(Math.abs(input))
      if (major > maxMajorAmount) {
        throw new RangeError(`Amount ${input} exceeds the maximum supported value (999,999,999,999,999.99).`)
      }
      return { negative: negative && major > 0n, major, minor: 0 }
    }
    if (Math.abs(input) >= maxSafeFractionalNumber) {
      throw new RangeError('Floating-point amount loses minor-unit precision; pass an exact decimal string.')
    }
    const text = String(input)
    if (/[eE]/.test(text)) {
      throw new RangeError('Scientific-notation number loses precision; pass an exact decimal string.')
    }
    const dot = text.indexOf('.')
    const fraction = dot >= 0 ? text.slice(dot + 1) : ''
    if (fraction.length > 2) {
      throw new RangeError('Amount has more than 2 decimal places or floating-point rounding drift; pass an exact decimal string.')
    }
    const negative = input < 0
    const intPart = (dot >= 0 ? text.slice(0, dot) : text).replace('-', '')
    const major = BigInt(intPart)
    const minor = Number(fraction.padEnd(2, '0'))
    if (major > maxMajorAmount) {
      throw new RangeError(`Amount ${input} exceeds the maximum supported value (999,999,999,999,999.99).`)
    }
    return { negative: negative && (major > 0n || minor > 0), major, minor }
  }

  if (typeof input !== 'string') {
    throw new RangeError('Amount must be a decimal string, safe number, or bigint.')
  }

  const trimmed = input.trim()
  if (!trimmed) {
    throw new RangeError('Amount cannot be empty.')
  }
  const match = decimalStringPattern.exec(trimmed)
  if (!match) {
    throw new RangeError(`Invalid amount string: "${input}".`)
  }
  const sign = match[1]
  const fraction = match[2] ?? ''
  if (fraction.length > 2) {
    throw new RangeError(`Amount "${input}" has more than 2 decimal places and would lose precision.`)
  }
  const integerDigits = trimmed
    .replace(/^[+-]/, '')
    .split(/[.,]/)[0]!
    .replace(/[\s\u00a0\u202f]/g, '')
  const major = BigInt(integerDigits)
  const minor = fraction ? Number(fraction.padEnd(2, '0')) : 0
  if (major > maxMajorAmount) {
    throw new RangeError(`Amount "${input}" exceeds the maximum supported value (999,999,999,999,999.99).`)
  }
  return { negative: sign === '-' && (major > 0n || minor > 0), major, minor }
}

/* ── Ukrainian grammar ─────────────────────────── */

const ukUnitsMasculine = ['', 'один', 'два', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять'] as const
const ukUnitsFeminine = ['', 'одна', 'дві', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять'] as const
const ukTeens = [
  'десять', 'одинадцять', 'дванадцять', 'тринадцять', 'чотирнадцять',
  'п’ятнадцять', 'шістнадцять', 'сімнадцять', 'вісімнадцять', 'дев’ятнадцять',
] as const
const ukTens = [
  '', '', 'двадцять', 'тридцять', 'сорок', 'п’ятдесят',
  'шістдесят', 'сімдесят', 'вісімдесят', 'дев’яносто',
] as const
const ukHundreds = [
  '', 'сто', 'двісті', 'триста', 'чотириста', 'п’ятсот',
  'шістсот', 'сімсот', 'вісімсот', 'дев’ятсот',
] as const

const ukScales: readonly { gender: UkrainianGender; forms: UkrainianForms }[] = [
  { gender: 'masculine', forms: ['', '', ''] },
  { gender: 'feminine', forms: ['тисяча', 'тисячі', 'тисяч'] },
  { gender: 'masculine', forms: ['мільйон', 'мільйони', 'мільйонів'] },
  { gender: 'masculine', forms: ['мільярд', 'мільярди', 'мільярдів'] },
  { gender: 'masculine', forms: ['трильйон', 'трильйони', 'трильйонів'] },
]

const ukCurrencies: Record<AmountInWordsCurrency, {
  majorGender: UkrainianGender
  majorForms: UkrainianForms
  minorGender: UkrainianGender
  minorForms: UkrainianForms
}> = {
  UAH: {
    majorGender: 'feminine',
    majorForms: ['гривня', 'гривні', 'гривень'],
    minorGender: 'feminine',
    minorForms: ['копійка', 'копійки', 'копійок'],
  },
  USD: {
    majorGender: 'masculine',
    majorForms: ['долар США', 'долари США', 'доларів США'],
    minorGender: 'masculine',
    minorForms: ['цент', 'центи', 'центів'],
  },
  EUR: {
    majorGender: 'masculine',
    majorForms: ['євро', 'євро', 'євро'],
    minorGender: 'masculine',
    minorForms: ['євроцент', 'євроценти', 'євроцентів'],
  },
}

function chooseUkrainianForm(value: number, forms: UkrainianForms): string {
  const mod100 = value % 100
  if (mod100 >= 11 && mod100 <= 19) return forms[2]
  const mod10 = value % 10
  if (mod10 === 1) return forms[0]
  if (mod10 >= 2 && mod10 <= 4) return forms[1]
  return forms[2]
}

function ukTripletToWords(value: number, gender: UkrainianGender): string {
  const words: string[] = []
  const hundred = Math.floor(value / 100)
  const remainder = value % 100
  if (hundred > 0) words.push(ukHundreds[hundred]!)
  if (remainder >= 10 && remainder < 20) {
    words.push(ukTeens[remainder - 10]!)
  } else {
    const ten = Math.floor(remainder / 10)
    const unit = remainder % 10
    if (ten > 0) words.push(ukTens[ten]!)
    if (unit > 0) words.push((gender === 'feminine' ? ukUnitsFeminine : ukUnitsMasculine)[unit]!)
  }
  return words.join(' ')
}

function ukIntegerToWords(value: bigint, gender: UkrainianGender): string {
  if (value === 0n) return 'нуль'
  const triplets: number[] = []
  let remaining = value
  while (remaining > 0n) {
    triplets.push(Number(remaining % 1000n))
    remaining /= 1000n
  }
  const parts: string[] = []
  for (let index = triplets.length - 1; index >= 0; index--) {
    const triplet = triplets[index]!
    if (triplet === 0) continue
    const scale = ukScales[index]!
    const tripletGender = index === 0 ? gender : scale.gender
    parts.push(ukTripletToWords(triplet, tripletGender))
    if (index > 0) parts.push(chooseUkrainianForm(triplet, scale.forms))
  }
  return parts.join(' ')
}

/* ── English grammar ─────────────────────────── */

const enUnits = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'] as const
const enTeens = [
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
] as const
const enTens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'] as const
const enScales = ['', 'thousand', 'million', 'billion', 'trillion'] as const

const enCurrencies: Record<AmountInWordsCurrency, {
  majorForms: EnglishForms
  minorForms: EnglishForms
}> = {
  UAH: { majorForms: ['hryvnia', 'hryvnias'], minorForms: ['kopiyka', 'kopiyky'] },
  USD: { majorForms: ['dollar', 'dollars'], minorForms: ['cent', 'cents'] },
  EUR: { majorForms: ['euro', 'euros'], minorForms: ['cent', 'cents'] },
}

function chooseEnglishForm(value: bigint | number, forms: EnglishForms): string {
  return value === 1 || value === 1n ? forms[0] : forms[1]
}

function enTripletToWords(value: number): string {
  const words: string[] = []
  const hundred = Math.floor(value / 100)
  const remainder = value % 100
  if (hundred > 0) words.push(`${enUnits[hundred]!} hundred`)
  if (remainder >= 10 && remainder < 20) {
    words.push(enTeens[remainder - 10]!)
  } else {
    const ten = Math.floor(remainder / 10)
    const unit = remainder % 10
    if (ten > 0 && unit > 0) words.push(`${enTens[ten]!}-${enUnits[unit]!}`)
    else if (ten > 0) words.push(enTens[ten]!)
    else if (unit > 0) words.push(enUnits[unit]!)
  }
  return words.join(' ')
}

function enIntegerToWords(value: bigint): string {
  if (value === 0n) return 'zero'
  const triplets: number[] = []
  let remaining = value
  while (remaining > 0n) {
    triplets.push(Number(remaining % 1000n))
    remaining /= 1000n
  }
  const parts: string[] = []
  for (let index = triplets.length - 1; index >= 0; index--) {
    const triplet = triplets[index]!
    if (triplet === 0) continue
    const words = enTripletToWords(triplet)
    parts.push(index > 0 ? `${words} ${enScales[index]!}` : words)
  }
  return parts.join(' ')
}

/** Refuses an unknown language: any fallback would put the wrong words into a contract. */
function readLanguage(locale: string): AmountInWordsLocale {
  const language = locale.toLowerCase().split('-')[0]
  if (language !== 'uk' && language !== 'en') {
    throw new RangeError(`Amounts in words support Ukrainian and English, not "${locale}".`)
  }
  return language
}

function capitalizeFirst(value: string, locale: AmountInWordsLocale): string {
  if (!value) return value
  const [first, ...rest] = [...value]
  return first!.toLocaleUpperCase(locale) + rest.join('')
}

/**
 * Converts a monetary amount into words in Ukrainian or English for contracts and legal documents.
 * Supports UAH (hryvnia/kopiyky), USD (dollars/cents), and EUR (euro/cents) up to 999 trillion,
 * with correct grammatical gender and case. Throws a `RangeError` for values that lose precision,
 * and for other languages and currencies.
 */
export function amountInWords(amount: string | number | bigint, options: AmountInWordsOptions = {}): string {
  const {
    locale: requestedLocale = 'uk',
    currency = 'UAH',
    minorFormat = 'words',
    includeZeroMinor = false,
    includeZeroMajor = minorFormat === 'digits',
    capitalize = false,
  } = options

  const locale = readLanguage(requestedLocale)
  if (!Object.hasOwn(ukCurrencies, currency)) {
    throw new RangeError(`Amounts in words support UAH, USD and EUR, not "${currency}".`)
  }
  const parsed = parseExactAmount(amount)
  const showMajor = parsed.major > 0n || parsed.minor === 0 || includeZeroMajor
  const showMinor = parsed.minor > 0 || minorFormat === 'digits' || includeZeroMinor

  let result: string
  if (locale === 'uk') {
    const spec = ukCurrencies[currency]
    const parts: string[] = []
    if (parsed.negative) parts.push('мінус')
    if (showMajor) {
      const majorWord = ukIntegerToWords(parsed.major, spec.majorGender)
      const majorUnit = chooseUkrainianForm(Number(parsed.major % 100n), spec.majorForms)
      parts.push(`${majorWord} ${majorUnit}`)
    }
    if (showMinor) {
      const minorText = minorFormat === 'digits'
        ? String(parsed.minor).padStart(2, '0')
        : ukIntegerToWords(BigInt(parsed.minor), spec.minorGender)
      const minorUnit = chooseUkrainianForm(parsed.minor, spec.minorForms)
      parts.push(`${minorText} ${minorUnit}`)
    }
    result = parts.join(' ')
  } else {
    const spec = enCurrencies[currency]
    const parts: string[] = []
    if (showMajor) {
      const majorWord = enIntegerToWords(parsed.major)
      const majorUnit = chooseEnglishForm(parsed.major, spec.majorForms)
      parts.push(`${majorWord} ${majorUnit}`)
    }
    if (showMinor) {
      const minorText = minorFormat === 'digits'
        ? String(parsed.minor).padStart(2, '0')
        : enIntegerToWords(BigInt(parsed.minor))
      const minorUnit = chooseEnglishForm(parsed.minor, spec.minorForms)
      parts.push(`${minorText} ${minorUnit}`)
    }
    const body = parts.join(' and ')
    result = parsed.negative ? `minus ${body}` : body
  }

  return capitalize ? capitalizeFirst(result, locale) : result
}

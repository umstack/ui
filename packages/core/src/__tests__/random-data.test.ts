import { describe, expect, it } from 'vitest'
import { CalendarState } from '../calendar.js'
import { calendarDate, dateValidation, parseDateValue } from '../date.js'
import { DateFieldState } from '../date-field.js'
import { InputMask, maskValue } from '../input-mask.js'
import {
  compareDecimals,
  currencyDigits,
  formatMoney,
  fromMinorUnits,
  normalizeMoney,
  parseMoney,
  stepMoney,
  toMinorUnits,
} from '../money.js'
import { createRng, forAll, type SeededRng } from './property-test.js'

const FUZZ_CHARS = [
  ...'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
  ...'абвгґдеєжзиіїйклмнопрстуфхцчшщьюяАБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ',
  ' ', '\t', '\n', '-', '+', '.', ',', '/', ':', '[', ']', '(', ')', '$', '€', '₴', '_', '#', '@', '*', '\\', '’', "'", '٠', '٣', '٫', '٬', '\u200e', '\u200f',
]

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function formatIso(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function randomValidDate(rng: SeededRng) {
  const edge = rng.int(0, 6)
  const year = edge === 0 ? rng.pick([1900, 1999, 2000, 2024, 2026, 2028, 2100]) : rng.int(1950, 2099)
  const month = edge === 1 ? 2 : rng.int(1, 12)
  const maxDay = daysInMonth(year, month)
  const day = edge === 2 ? maxDay : edge === 3 ? 1 : rng.int(1, maxDay)
  return { year, month, day, iso: formatIso(year, month, day) }
}

function randomDecimal(rng: SeededRng, maxDigits: number, allowNegative = true): string {
  const sign = allowNegative && rng.bool(0.35) ? '-' : ''
  const intLen = rng.int(1, 14)
  let whole = ''
  for (let i = 0; i < intLen; i++) {
    whole += String(i === 0 && intLen > 1 ? rng.int(1, 9) : rng.int(0, 9))
  }
  if (maxDigits === 0 || rng.bool(0.25)) {
    return `${sign}${whole}`
  }
  const fracLen = rng.int(1, maxDigits)
  let frac = ''
  for (let i = 0; i < fracLen; i++) frac += String(rng.int(0, 9))
  return `${sign}${whole}.${frac}`
}

describe('seeded property-test runner', () => {
  it('prints the exact seed, iteration, and failing input on failure and reproduces deterministically', () => {
    let firstError = ''
    let secondError = ''
    try {
      forAll('intentional failure check', rng => ({ n: rng.int(0, 1000) }), ({ n }) => {
        expect(n).toBeLessThan(100)
      }, { seed: 424242, iterations: 50 })
    } catch (error) {
      firstError = (error as Error).message
    }
    try {
      forAll('intentional failure check', rng => ({ n: rng.int(0, 1000) }), ({ n }) => {
        expect(n).toBeLessThan(100)
      }, { seed: 424242, iterations: 50 })
    } catch (error) {
      secondError = (error as Error).message
    }

    expect(firstError).toContain('Seed: 424242')
    expect(firstError).toContain('UMSTACK_TEST_SEED=424242')
    expect(firstError).toContain('Input: {')
    expect(firstError).toBe(secondError)
  })
})

describe('random-data properties: dates', () => {
  const TIME_ZONES = ['UTC', 'Europe/Kyiv', 'America/New_York', 'Asia/Tokyo', 'Pacific/Kiritimati'] as const
  const LOCALES = ['en-US', 'uk-UA', 'de-DE', 'ar-EG'] as const

  it('round-trips random valid ISO dates, date-times, and zoned date-times', () => {
    forAll('parseDateValue round-trip', rng => {
      const d = randomValidDate(rng)
      const kind = rng.pick(['date', 'datetime', 'zoned'] as const)
      const hour = String(rng.int(0, 23)).padStart(2, '0')
      const minute = String(rng.int(0, 59)).padStart(2, '0')
      const second = String(rng.int(0, 59)).padStart(2, '0')
      const tz = rng.pick(TIME_ZONES)
      return { ...d, kind, hour, minute, second, tz }
    }, input => {
      if (input.kind === 'date') {
        const parsed = parseDateValue(input.iso)
        expect(parsed).toBeDefined()
        expect(parsed!.toString()).toBe(input.iso)
      } else if (input.kind === 'datetime') {
        const iso = `${input.iso}T${input.hour}:${input.minute}:${input.second}`
        const parsed = parseDateValue(iso)
        expect(parsed).toBeDefined()
        expect(parsed!.toString()).toBe(iso)
      } else {
        const iso = `${input.iso}T${input.hour}:${input.minute}:${input.second}[${input.tz}]`
        const parsed = parseDateValue(iso)
        expect(parsed).toBeDefined()
        expect(calendarDate(iso, 'en-US', 'gregory')?.toString()).toBe(input.iso)
      }
    }, { iterations: 250 })
  })

  it('enforces dateValidation min/max/unavailable/disabled invariants across random dates', () => {
    forAll('dateValidation bounds and constraints', rng => {
      const dates = [randomValidDate(rng).iso, randomValidDate(rng).iso, randomValidDate(rng).iso].sort()
      return {
        min: dates[0]!,
        mid: dates[1]!,
        max: dates[2]!,
        disabled: rng.bool(0.15),
        readOnly: rng.bool(0.15),
      }
    }, ({ min, mid, max, disabled, readOnly }) => {
      if (disabled || readOnly) {
        expect(dateValidation(mid, { min: max, max: min, disabled, readOnly })).toBe('')
        expect(dateValidation('', { required: true, disabled, readOnly })).toBe('')
        return
      }
      expect(dateValidation(mid, { min, max })).toBe('')
      expect(dateValidation(mid, { min, max, unavailableDates: [mid] })).toBe('This date is unavailable.')
      if (min < mid) {
        expect(dateValidation(min, { min: mid, max })).toContain('on or after')
      }
      if (max > mid) {
        expect(dateValidation(max, { min, max: mid })).toContain('on or before')
      }
    }, { iterations: 250 })
  })

  it('never throws on random malformed date fuzz strings', () => {
    forAll('date fuzz resilience', rng => {
      const special = rng.int(0, 5)
      if (special === 0) return `${rng.int(1900, 2100)}-${rng.int(13, 99)}-${rng.int(1, 31)}`
      if (special === 1) return `${rng.int(1900, 2100)}-02-${rng.int(30, 45)}`
      return rng.string(FUZZ_CHARS, 0, 40)
    }, text => {
      const parsed = parseDateValue(text)
      const message = dateValidation(text, { required: true, min: '2020-01-01', max: '2030-12-31' })
      expect(typeof message).toBe('string')
      if (!parsed && text.length > 0) {
        expect(message).toBe('Enter a valid date.')
      }
    }, { iterations: 300 })
  })

  it('preserves CalendarState grid structure and DateFieldState edits under random inputs', () => {
    forAll('CalendarState and DateFieldState invariants', rng => {
      const d = randomValidDate(rng)
      const locale = rng.pick(LOCALES)
      const steps = rng.int(-3, 3)
      return { date: d.iso, locale, steps }
    }, ({ date, locale, steps }) => {
      const cal = new CalendarState({ defaultValue: date, locale })
      if (steps !== 0) cal.page(steps > 0 ? 1 : -1)
      const months = cal.months
      expect(months.length).toBeGreaterThanOrEqual(1)
      for (const month of months) {
        expect(month.weekdays).toHaveLength(7)
        for (const week of month.weeks) {
          expect(week).toHaveLength(7)
        }
      }

      const field = new DateFieldState({ defaultValue: date, locale })
      expect(field.serializedValue).toBe(date)
      field.step('day', 1)
      expect(parseDateValue(field.serializedValue)).toBeDefined()
    }, { iterations: 120 })
  })
})

describe('random-data properties: money', () => {
  const CURRENCIES = ['UAH', 'USD', 'EUR', 'JPY', 'KRW', 'KWD', 'BHD', 'CLF'] as const
  const LOCALES = ['en-US', 'uk-UA', 'de-DE', 'fr-FR'] as const

  it('round-trips exact decimal amounts through minor units without floating-point loss', () => {
    forAll('minor units exact round-trip', rng => {
      const currency = rng.pick(CURRENCIES)
      const digits = currencyDigits(currency)
      const amount = randomDecimal(rng, digits)
      return { currency, amount }
    }, ({ currency, amount }) => {
      const normalized = normalizeMoney(amount, currency)
      expect(normalized).toBeDefined()
      const minor = toMinorUnits(amount, currency)
      expect(minor).toBeDefined()
      expect(fromMinorUnits(minor!, currency)).toBe(normalized)
    }, { iterations: 300 })
  })

  it('maintains strict total order in compareDecimals agreeing with BigInt minor units', () => {
    forAll('compareDecimals total order', rng => {
      const currency = rng.pick(CURRENCIES)
      const digits = currencyDigits(currency)
      return {
        currency,
        a: randomDecimal(rng, digits),
        b: randomDecimal(rng, digits),
        c: randomDecimal(rng, digits),
      }
    }, ({ currency, a, b, c }) => {
      expect(compareDecimals(a, a)).toBe(0)
      const ab = compareDecimals(a, b)!
      const ba = compareDecimals(b, a)!
      expect(ab).toBe(ba === 0 ? 0 : -ba)

      const ma = toMinorUnits(a, currency)!
      const mb = toMinorUnits(b, currency)!
      expect(ab).toBe(ma < mb ? -1 : ma > mb ? 1 : 0)

      const bc = compareDecimals(b, c)!
      const ac = compareDecimals(a, c)!
      if (ab <= 0 && bc <= 0) expect(ac).toBeLessThanOrEqual(0)
      if (ab >= 0 && bc >= 0) expect(ac).toBeGreaterThanOrEqual(0)
    }, { iterations: 300 })
  })

  it('round-trips formatMoney -> parseMoney across currencies and locales', () => {
    forAll('formatMoney -> parseMoney round-trip', rng => {
      const currency = rng.pick(CURRENCIES)
      const locale = rng.pick(LOCALES)
      const digits = currencyDigits(currency)
      // Keep amounts within practical human values (up to 10^10)
      const whole = String(rng.int(0, 999_999_999))
      const sign = rng.bool(0.3) && whole !== '0' ? '-' : ''
      const frac = digits > 0 ? `.${String(rng.int(0, 10 ** digits - 1)).padStart(digits, '0')}` : ''
      return { currency, locale, amount: `${sign}${whole}${frac}` }
    }, ({ currency, locale, amount }) => {
      const expected = normalizeMoney(amount, currency)!
      const formatted = formatMoney(expected, currency, locale, 'symbol')
      const parsed = parseMoney(formatted, { currency, locale })
      expect(parsed).toEqual({ kind: 'amount', value: expected, currency })
    }, { iterations: 250 })
  })

  it('respects min/max clamping and reversibility in stepMoney', () => {
    forAll('stepMoney bounds and inverse', rng => {
      const currency = rng.pick(CURRENCIES)
      const digits = currencyDigits(currency)
      const nums = [rng.int(-5000, 5000), rng.int(-5000, 5000), rng.int(-5000, 5000)].sort((x, y) => x - y)
      const stepUnits = BigInt(rng.int(1, 50))
      return {
        currency,
        min: fromMinorUnits(BigInt(nums[0]!), currency),
        val: fromMinorUnits(BigInt(nums[1]!), currency),
        max: fromMinorUnits(BigInt(nums[2]!), currency),
        step: fromMinorUnits(stepUnits, currency),
      }
    }, ({ currency, min, val, max, step }) => {
      const up = stepMoney(val, 1, currency, { min, max, step })
      const down = stepMoney(val, -1, currency, { min, max, step })
      expect(compareDecimals(up, min)).toBeGreaterThanOrEqual(0)
      expect(compareDecimals(up, max)).toBeLessThanOrEqual(0)
      expect(compareDecimals(down, min)).toBeGreaterThanOrEqual(0)
      expect(compareDecimals(down, max)).toBeLessThanOrEqual(0)
      expect(compareDecimals(up, val)).toBeGreaterThanOrEqual(0)
      expect(compareDecimals(down, val)).toBeLessThanOrEqual(0)

      // When stepping up did not hit max, stepping down returns to the original value.
      if (compareDecimals(up, max)! < 0 && compareDecimals(up, val)! > 0) {
        expect(stepMoney(up, -1, currency, { min, max, step })).toBe(val)
      }
    }, { iterations: 200 })
  })

  it('never throws on arbitrary fuzz text in parseMoney and normalizeMoney', () => {
    forAll('money fuzz resilience', rng => ({
      text: rng.string(FUZZ_CHARS, 0, 120),
      currency: rng.pick(CURRENCIES),
      locale: rng.pick(LOCALES),
    }), ({ text, currency, locale }) => {
      const parsed = parseMoney(text, { currency, currencies: ['USD', 'EUR', 'UAH'], locale })
      expect(['empty', 'amount', 'decimals', 'currency', 'invalid']).toContain(parsed.kind)
      if (parsed.kind === 'amount') {
        expect(toMinorUnits(parsed.value, parsed.currency)).toBeDefined()
      }
      normalizeMoney(text, currency)
    }, { iterations: 300 })
  })
})

describe('random-data properties: input masks', () => {
  const PRESETS = ['edrpou', 'rnokpp', 'iban', 'date'] as const
  const PATTERN_TOKENS = ['#', '#', '#', '@', '*', '-', '.', ' ', '/'] as const

  function randomPattern(rng: SeededRng): string {
    const len = rng.int(3, 16)
    let out = ''
    let slots = 0
    for (let i = 0; i < len; i++) {
      const tok = rng.pick(PATTERN_TOKENS)
      out += tok
      if (tok === '#' || tok === '@' || tok === '*') slots++
    }
    if (slots === 0) out += '##'
    return out
  }

  it('makes InputMask.format idempotent and consistent across presets and random patterns', () => {
    forAll('InputMask format idempotence', rng => {
      const usePreset = rng.bool(0.5)
      const source = usePreset ? rng.pick(PRESETS) : { pattern: randomPattern(rng) }
      const raw = rng.string(FUZZ_CHARS, 0, 40)
      return { source, raw }
    }, ({ source, raw }) => {
      const first = maskValue(source, raw)
      const second = maskValue(source, first.value)
      expect(second).toEqual(first)
      if (first.value === '') {
        expect(first.masked).toBe('')
        expect(first.complete).toBe(false)
      }
      if (first.complete) {
        expect(first.value).not.toContain('_')
      }
    }, { iterations: 300 })
  })

  it('maintains valid caret bounds and never throws across random edit sequences', () => {
    forAll('InputMask random edit sequences', rng => {
      const mask = rng.bool(0.5)
        ? new InputMask(rng.pick(PRESETS))
        : new InputMask({ pattern: randomPattern(rng), pad: rng.bool(0.3) ? '0' : undefined })
      const ops = Array.from({ length: rng.int(5, 25) }, () => ({
        isDelete: rng.bool(0.35),
        backward: rng.bool(0.5),
        insert: rng.string(FUZZ_CHARS, 1, 5),
        r1: rng.next(),
        r2: rng.next(),
      }))
      return { mask, ops }
    }, ({ mask, ops }) => {
      let cells = mask.cells('')
      for (const op of ops) {
        const displayed = mask.describe(cells).masked
        const a = Math.floor(op.r1 * (displayed.length + 1))
        const b = Math.floor(op.r2 * (displayed.length + 1))
        const start = Math.min(a, b)
        const end = Math.max(a, b)
        const result = op.isDelete
          ? mask.edit(cells, start, end === start && start > 0 ? start - 1 : end, '', op.backward)
          : mask.edit(cells, start, end, op.insert)
        cells = result.cells
        const after = mask.describe(cells)
        expect(result.caret).toBeGreaterThanOrEqual(0)
        expect(result.caret).toBeLessThanOrEqual(after.masked.length)
      }

      // Deleting the entire displayed range always clears the mask completely.
      const finalText = mask.describe(cells).masked
      const cleared = mask.edit(cells, 0, finalText.length, '', true)
      expect(mask.describe(cleared.cells).value).toBe('')
      expect(cleared.caret).toBe(0)
    }, { iterations: 150 })
  })

  it('rejects random foreign IBANs and normalizes random ISO/local dates in presets', () => {
    const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
    const digits = [...'0123456789']
    const rngCheck = createRng(12345)
    expect(rngCheck.int(1, 1)).toBe(1)

    forAll('iban foreign country rejection', rng => {
      let cc = rng.pick(letters) + rng.pick(letters)
      if (cc === 'UA') cc = 'DE'
      const body = rng.string(digits, 14, 20)
      return `${cc}${body}`
    }, foreignIban => {
      const formatted = maskValue('iban', foreignIban)
      expect(formatted.value).toBe('')
      expect(formatted.complete).toBe(false)
    }, { iterations: 150 })

    forAll('date preset ISO and local normalization', rng => randomValidDate(rng), ({ year, month, day, iso }) => {
      const dd = String(day).padStart(2, '0')
      const mm = String(month).padStart(2, '0')
      const yyyy = String(year).padStart(4, '0')
      const expectedMasked = `${dd}.${mm}.${yyyy}`
      const fromIso = maskValue('date', iso)
      expect(fromIso.masked).toBe(expectedMasked)
      expect(fromIso.complete).toBe(true)

      const fromLocal = maskValue('date', `${day}.${month}.${yyyy}`)
      expect(fromLocal.masked).toBe(expectedMasked)
      expect(fromLocal.complete).toBe(true)
    }, { iterations: 150 })
  })
})

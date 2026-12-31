import { afterEach, describe, expect, it } from 'vitest'
import { CalendarState } from '../calendar.js'
import { calendarDate, dateValidation, parseDateValue } from '../date.js'
import { DateFieldState } from '../date-field.js'
import { formatDatePickerValue, getDatePickerDays, parseDatePickerValue } from '../date-picker-grid.js'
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
import { forAll, type SeededRng } from './property-test.js'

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

const DAY = 86_400_000

/** What a wall clock in this zone shows at that moment, from `Intl` and not from the code under test. */
function clockIn(timeZone: string, moment: Date): string {
  return moment.toLocaleString('sv-SE', { timeZone })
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
  // Well past 2^53, where a floating point number starts to lose units.
  const intLen = rng.bool(0.2) ? rng.int(17, 38) : rng.int(1, 14)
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
      const kind = rng.pick(['date', 'datetime', 'zoned'] as const)
      let d = randomValidDate(rng)
      // Before 1996 these zones had offsets with seconds, and Kiritimati left out a whole day.
      while (kind === 'zoned' && d.year < 1996) d = randomValidDate(rng)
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
        // The written value names one moment, and `Intl` shows the same clock for it. A skipped hour moves on by one hour.
        const written = parsed!.toString()
        const clock = clockIn(input.tz, new Date(written.slice(0, written.indexOf('['))))
        const typed = `${input.iso} ${input.hour}:${input.minute}:${input.second}`
        expect([typed, `${input.iso} ${String(Number(input.hour) + 1).padStart(2, '0')}:${input.minute}:${input.second}`]).toContain(clock)
        expect(parseDateValue(written)!.toString()).toBe(written)
      }
    }, { iterations: 250 })
  })

  it.each([
    ['spring in Kyiv skips 03:30', '2026-03-29T03:30[Europe/Kyiv]', '2026-03-29T04:30:00+03:00[Europe/Kyiv]'],
    ['autumn in Kyiv has 03:30 twice, and the first is meant', '2026-10-25T03:30[Europe/Kyiv]', '2026-10-25T03:30:00+03:00[Europe/Kyiv]'],
    ['the second 03:30 in Kyiv keeps its offset', '2026-10-25T03:30:00+02:00[Europe/Kyiv]', '2026-10-25T03:30:00+02:00[Europe/Kyiv]'],
    ['spring in New York skips 02:30', '2026-03-08T02:30[America/New_York]', '2026-03-08T03:30:00-04:00[America/New_York]'],
    ['autumn in New York has 01:30 twice', '2026-11-01T01:30[America/New_York]', '2026-11-01T01:30:00-04:00[America/New_York]'],
  ])('reads a clock change: %s', (_, text, written) => {
    expect(parseDateValue(text)!.toString()).toBe(written)
    expect(calendarDate(text)!.toString()).toBe(text.slice(0, 10))
  })

  it('knows that the second 03:30 of an autumn night is later than the first', () => {
    const [first, second] = ['2026-10-25T03:30:00+03:00[Europe/Kyiv]', '2026-10-25T03:30:00+02:00[Europe/Kyiv]']
    expect(dateValidation(first, { min: second })).toContain('on or after')
    expect(dateValidation(second, { min: first })).toBe('')
    expect(dateValidation(second, { max: first })).toContain('on or before')
  })

  it('has 29 February only in leap years', () => {
    forAll('leap years', rng => rng.pick([rng.int(1, 9999), 100 * rng.int(1, 99), 4 * rng.int(1, 2499)]), year => {
      const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
      const iso = formatIso(year, 2, 29)
      expect(parseDateValue(iso)?.toString()).toBe(leap ? iso : undefined)
      if (year >= 1000) expect(maskValue('date', iso).complete).toBe(true)
    }, { iterations: 300 })
    expect([1900, 2000, 2024, 2026, 2100].filter(year => parseDateValue(`${year}-02-29`))).toEqual([2000, 2024])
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
      expect(dateValidation(mid, { min, max, unavailableDates: [mid] })).toBe('This date is unavailable. Choose another date.')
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
        expect(message).toBe('This date is incomplete or does not exist. Enter a full date.')
      }
    }, { iterations: 300 })
  })

  it('shows every day of a month once, in order and under its weekday', () => {
    forAll('calendar grid', rng => ({
      date: randomValidDate(rng).iso,
      locale: rng.pick(LOCALES),
      firstDayOfWeek: rng.pick([undefined, 'mon', 'sat', 'sun'] as const),
      fixedWeeks: rng.bool(),
      visibleMonths: rng.int(1, 3),
      page: rng.pick([-1, 0, 1] as const),
    }), ({ date, locale, firstDayOfWeek, fixedWeeks, visibleMonths, page }) => {
      const calendar = new CalendarState({ defaultValue: date, locale, firstDayOfWeek, fixedWeeks, visibleMonths })
      if (page) calendar.page(page)
      const first = new Date(`${date.slice(0, 7)}-01T00:00Z`)
      calendar.months.forEach((month, index) => {
        const shown = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + page * visibleMonths + index, 1))
        const year = shown.getUTCFullYear()
        const number = shown.getUTCMonth() + 1
        const cells = month.weeks.flat()
        expect(cells.filter(cell => !cell.outside).map(cell => cell.value))
          .toEqual(Array.from({ length: daysInMonth(year, number) }, (_, day) => formatIso(year, number, day + 1)))
        const start = Date.parse(cells[0]!.value)
        expect(cells.map(cell => Date.parse(cell.value))).toEqual(cells.map((_, day) => start + day * DAY))
        expect(month.weeks.every(week => week.length === 7)).toBe(true)
        if (fixedWeeks) expect(month.weeks).toHaveLength(6)
        const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
        expect(month.weekdays.map(day => day.long)).toEqual(cells.slice(0, 7).map(cell => weekday.format(new Date(cell.value))))
      })
    }, { iterations: 120 })
  })

  it('steps a day through its month and keeps the month and the year', () => {
    forAll('date field day step', rng => ({ ...randomValidDate(rng), locale: rng.pick(LOCALES), direction: rng.pick([-1, 1] as const) }),
      ({ year, month, day, iso, locale, direction }) => {
        const field = new DateFieldState({ defaultValue: iso, locale })
        expect(field.serializedValue).toBe(iso)
        const days = daysInMonth(year, month)
        field.step('day', direction)
        expect(field.serializedValue).toBe(formatIso(year, month, (day - 1 + direction + days) % days + 1))
      }, { iterations: 200 })
  })

  describe('where the clock changes at midnight', () => {
    const zone = process.env.TZ
    afterEach(() => {
      if (zone === undefined) delete process.env.TZ
      else process.env.TZ = zone
    })

    it.each(['UTC', 'Europe/Kyiv', 'Asia/Beirut', 'Africa/Cairo', 'America/Havana', 'America/Santiago', 'Asia/Tehran'])(
      'the date picker shows every day once and allows min and max in %s', timeZone => {
        process.env.TZ = timeZone
        // Some versions of `Intl` still write Europe/Kiev.
        expect(new Date().toLocaleString()).toBe(new Date().toLocaleString(undefined, { timeZone }))
        forAll(`date picker grid in ${timeZone}`, rng => {
          const { year, month } = randomValidDate(rng)
          const days = [rng.int(1, 28), rng.int(1, 28)].sort((a, b) => a - b)
          return { year, month, min: formatIso(year, month, days[0]!), max: formatIso(year, month, days[1]!) }
        }, ({ year, month, min, max }) => {
          const grid = getDatePickerDays(new Date(year, month - 1, 1), parseDatePickerValue(min), parseDatePickerValue(min), parseDatePickerValue(max))
          const inMonth = grid.filter(day => !day.outside)
          const all = Array.from({ length: daysInMonth(year, month) }, (_, day) => formatIso(year, month, day + 1))
          expect(inMonth.map(day => day.key)).toEqual(all)
          expect(inMonth.filter(day => !day.disabled).map(day => day.key)).toEqual(all.filter(day => day >= min && day <= max))
          expect(inMonth.filter(day => day.selected).map(day => day.key)).toEqual([min])
          expect(grid.map(day => formatDatePickerValue(day.date))).toEqual(grid.map(day => day.key))
        }, { iterations: 400 })
      })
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

  it('counts minor units by hand: no cents in JPY and KRW, three places in KWD, and more digits than a number can hold', () => {
    expect(toMinorUnits('1500', 'JPY')).toBe(1500n)
    expect(toMinorUnits('1500', 'UAH')).toBe(150000n)
    expect(toMinorUnits('1.234', 'KWD')).toBe(1234n)
    expect(fromMinorUnits(5n, 'JPY')).toBe('5')
    expect(fromMinorUnits(-5n, 'UAH')).toBe('-0.05')
    expect(toMinorUnits('90071992547409931234.56', 'UAH')).toBe(9007199254740993123456n)
    expect(formatMoney('90071992547409931234.56', 'USD', 'en-US')).toBe('$90,071,992,547,409,931,234.56')
    expect(formatMoney('90071992547409931234', 'JPY', 'en-US')).toBe('¥90,071,992,547,409,931,234')
    expect(stepMoney('9007199254740993', 1, 'KRW')).toBe('9007199254740994')
    expect(parseMoney('90 071 992 547 409 931 234,56 ₴', { currency: 'UAH', locale: 'uk-UA' }))
      .toEqual({ kind: 'amount', value: '90071992547409931234.56', currency: 'UAH' })
  })

  it('never rounds: an amount with too many decimal places is refused', () => {
    forAll('too many decimal places', rng => {
      const currency = rng.pick(CURRENCIES)
      const digits = currencyDigits(currency)
      const extra = `${rng.string([...'0123456789'], digits, digits)}${rng.int(1, 9)}`
      return { currency, digits, whole: randomDecimal(rng, 0), extra }
    }, ({ currency, digits, whole, extra }) => {
      expect(normalizeMoney(`${whole}.${extra}`, currency)).toBeUndefined()
      expect(toMinorUnits(`${whole}.${extra}`, currency)).toBeUndefined()
      expect(parseMoney(`${whole}.${extra}`, { currency, locale: 'en-US' }).kind).not.toBe('amount')
      // Zeros at the end say nothing new.
      expect(normalizeMoney(`${whole}.${'0'.repeat(digits + 1)}`, currency)).toBe(normalizeMoney(whole, currency))
    }, { iterations: 200 })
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
      const whole = rng.bool(0.2) ? randomDecimal(rng, 0, false) : String(rng.int(0, 999_999_999))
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

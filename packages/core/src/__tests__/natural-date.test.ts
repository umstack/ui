import { describe, expect, it, vi } from 'vitest'
import { formatNaturalDate, parseNaturalDate } from '../natural-date.js'

const ref = '2026-12-25'

describe('parseNaturalDate', () => {
  it('understands Ukrainian and English relative day words', () => {
    expect(parseNaturalDate('завтра', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-26')
    expect(parseNaturalDate('вчора', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-24')
    expect(parseNaturalDate('учора', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-24')
    expect(parseNaturalDate('сьогодні', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-25')
    expect(parseNaturalDate('післязавтра', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-27')
    expect(parseNaturalDate('позавчора', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-23')
    expect(parseNaturalDate('tomorrow', { referenceDate: ref, locale: 'en' })?.iso).toBe('2026-12-26')
    expect(parseNaturalDate('yesterday', { referenceDate: ref, locale: 'en' })?.iso).toBe('2026-12-24')
    expect(parseNaturalDate('today', { referenceDate: ref, locale: 'en' })?.iso).toBe('2026-12-25')
  })

  it('handles year boundaries, month ends, and leap years accurately', () => {
    expect(parseNaturalDate('завтра', { referenceDate: '2026-12-31', locale: 'uk' })?.iso).toBe('2027-01-01')
    expect(parseNaturalDate('вчора', { referenceDate: '2026-01-01', locale: 'uk' })?.iso).toBe('2025-12-31')
    expect(parseNaturalDate('через місяць', { referenceDate: '2026-01-31', locale: 'uk' })?.iso).toBe('2026-02-28')
    expect(parseNaturalDate('in 1 month', { referenceDate: '2024-01-31', locale: 'en' })?.iso).toBe('2024-02-29')
    expect(parseNaturalDate('29 лютого 2024', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2024-02-29')
    expect(parseNaturalDate('29 лютого 2025', { referenceDate: ref, locale: 'uk' })).toBeUndefined()
    expect(parseNaturalDate('31 лютого', { referenceDate: ref, locale: 'uk' })).toBeUndefined()
    expect(parseNaturalDate('31 April 2026', { referenceDate: ref, locale: 'en' })).toBeUndefined()
  })

  it('understands named Ukrainian and English months with or without year and preferFuture', () => {
    expect(parseNaturalDate('15 січня', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-01-15')
    expect(parseNaturalDate('15 січня', { referenceDate: ref, locale: 'uk', preferFuture: true })?.iso).toBe('2027-01-15')
    expect(parseNaturalDate('15 січня 2028 р.', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2028-01-15')
    expect(parseNaturalDate('15 Jan', { referenceDate: ref, locale: 'en' })?.iso).toBe('2026-01-15')
    expect(parseNaturalDate('January 15, 2027', { referenceDate: ref, locale: 'en' })?.iso).toBe('2027-01-15')
    expect(parseNaturalDate('15th March', { referenceDate: ref, locale: 'en' })?.iso).toBe('2026-03-15')
  })

  it('understands relative offsets, weekdays with apostrophe variants, and numeric formats', () => {
    expect(parseNaturalDate('через 3 дні', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-28')
    expect(parseNaturalDate('2 дні тому', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-23')
    expect(parseNaturalDate('in 2 weeks', { referenceDate: ref, locale: 'en' })?.iso).toBe('2027-01-08')
    expect(parseNaturalDate('a week ago', { referenceDate: ref, locale: 'en' })?.iso).toBe('2026-12-18')

    // 2026-12-25 is a Friday.
    expect(parseNaturalDate('понеділок', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-12-28')
    expect(parseNaturalDate("п'ятниця", { referenceDate: ref, locale: 'uk' })?.iso).toBe('2027-01-01')
    expect(parseNaturalDate('п’ятниця', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2027-01-01')
    expect(parseNaturalDate('пʼятниця', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2027-01-01')
    expect(parseNaturalDate('last monday', { referenceDate: ref, locale: 'en' })?.iso).toBe('2026-12-21')

    expect(parseNaturalDate('2026-05-09', { referenceDate: ref })?.iso).toBe('2026-05-09')
    expect(parseNaturalDate('09.05.2026', { referenceDate: ref, locale: 'uk' })?.iso).toBe('2026-05-09')
    expect(parseNaturalDate('05/09/2026', { referenceDate: ref, locale: 'en-US' })?.iso).toBe('2026-05-09')
    expect(parseNaturalDate('09/05/2026', { referenceDate: ref, locale: 'en-GB' })?.iso).toBe('2026-05-09')
  })

  it('rejects empty and unrecognizable strings and formats dates without timezone shift', () => {
    expect(parseNaturalDate('', { referenceDate: ref })).toBeUndefined()
    expect(parseNaturalDate('   ', { referenceDate: ref })).toBeUndefined()
    expect(parseNaturalDate('someday soon', { referenceDate: ref })).toBeUndefined()
    expect(parseNaturalDate('2026-02-30', { referenceDate: ref })).toBeUndefined()

    const formatted = formatNaturalDate('2026-01-15', 'en-US')
    expect(formatted).toContain('2026')
    expect(formatted).toContain('15')
  })
})

describe('parseNaturalDate — phrases people type', () => {
  const uk = (text: string, options = {}) => parseNaturalDate(text, { referenceDate: ref, locale: 'uk', ...options })?.iso

  it('understands the genitive and a preposition before a weekday', () => {
    // 2026-12-25 is a Friday.
    expect(uk('наступного понеділка')).toBe('2026-12-28')
    expect(uk('у наступний понеділок')).toBe('2026-12-28')
    expect(uk('в наступну середу')).toBe('2026-12-30')
    expect(uk('минулої п’ятниці')).toBe('2026-12-18')
    expect(uk('цієї неділі')).toBe('2026-12-27')
    expect(uk('у четвер')).toBe('2026-12-31')
    expect(uk('on Monday')).toBe('2026-12-28')
    expect(uk('poniedziałek')).toBe('2026-12-28')
    expect(uk('Montag')).toBe('2026-12-28')
  })

  it('understands "року" and the ordinal ending', () => {
    expect(uk('15 січня 2027 року')).toBe('2027-01-15')
    expect(uk('15 січня 2027р.')).toBe('2027-01-15')
    expect(uk('15-го січня')).toBe('2026-01-15')
  })

  it.each(['uk-UA', 'en-US', 'en-GB', 'pl-PL', 'de-DE', 'fr', 'es', 'it', 'ar', 'ar-EG', 'ar-LB', 'hu', 'en-XA'])('reads back the text it shows in %s', locale => {
    for (let month = 1; month <= 12; month++) {
      const iso = `2027-${String(month).padStart(2, '0')}-0${(month % 7) + 1}`
      const text = formatNaturalDate(iso, locale)
      expect(parseNaturalDate(text, { referenceDate: ref, locale })?.iso, text).toBe(iso)
    }
  })

  it.each([
    ['fr', 'demain', '2026-12-26'],
    ['fr', 'aujourd’hui', '2026-12-25'],
    ['fr', "aujourd'hui", '2026-12-25'],
    ['fr', '15 février', '2026-02-15'],
    ['fr', '15 fevrier 2027', '2027-02-15'],
    ['fr', 'lundi', '2026-12-28'],
    ['es', 'mañana', '2026-12-26'],
    ['es', 'ayer', '2026-12-24'],
    ['es', '15 de enero de 2027', '2027-01-15'],
    ['ar', 'غداً', '2026-12-26'],
    ['ar', 'غدًا', '2026-12-26'],
    ['ar', '15 يناير', '2026-01-15'],
    ['ar-EG', '١٥ يناير ٢٠٢٧', '2027-01-15'],
  ])('understands %s "%s" from the names that the browser has', (locale, text, iso) => {
    expect(parseNaturalDate(text, { referenceDate: ref, locale })?.iso).toBe(iso)
  })

  it.each(['de enero', 'enero', '15 enero 27', '32 de enero', '31 de febrero', '15 enero febrero', '15 de enero gracias', 'mañana 15 de enero'])(
    'does not guess a date from Spanish "%s"',
    text => { expect(parseNaturalDate(text, { referenceDate: ref, locale: 'es' })).toBeUndefined() },
  )

  it('goes to the next leap year for 29 February only when a future date is wanted', () => {
    expect(uk('29 лютого')).toBeUndefined()
    expect(uk('29 лютого', { preferFuture: true })).toBe('2028-02-29')
    expect(uk('29 лютого', { preferFuture: true, referenceDate: '2028-02-29' })).toBe('2028-02-29')
    expect(uk('29 лютого', { preferFuture: true, referenceDate: '2028-03-01' })).toBe('2032-02-29')
    expect(uk('29.02', { preferFuture: true })).toBe('2028-02-29')
    expect(uk('30 лютого', { preferFuture: true })).toBeUndefined()
  })

  it('reads slash dates in the order of the locale, and the other way when only that is a date', () => {
    const slash = (text: string, locale: string) => parseNaturalDate(text, { referenceDate: ref, locale })?.iso
    expect(slash('01/02/2027', 'en')).toBe('2027-01-02')
    expect(slash('01/02/2027', 'en-US')).toBe('2027-01-02')
    expect(slash('01/02/2027', 'en-GB')).toBe('2027-02-01')
    expect(slash('01/02/2027', 'uk')).toBe('2027-02-01')
    expect(slash('01/15/2027', 'uk')).toBe('2027-01-15')
    expect(slash('15/01/2027', 'en-US')).toBe('2027-01-15')
    expect(slash('13/13/2027', 'uk')).toBeUndefined()
  })

  it.each([
    'constructor', '__proto__', '15 constructor', 'через 10000 років', '10000 років тому', 'in 9000 years',
    '15', '15.01.27', '32 січня', '0 січня', 'січень', '15 січня 27',
  ])('does not guess a date from "%s"', text => {
    expect(uk(text)).toBeUndefined()
  })
})

it('takes "today" from the clock of the device, not from UTC', () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 31, 23, 30) })
  try {
    expect(parseNaturalDate('завтра', { locale: 'uk' })?.iso).toBe('2027-01-01')
    vi.setSystemTime(new Date(2027, 0, 1, 0, 30))
    expect(parseNaturalDate('сьогодні', { locale: 'uk' })?.iso).toBe('2027-01-01')
  } finally {
    vi.useRealTimers()
  }
})

import { describe, expect, it } from 'vitest'
import { comboChartView, smallMultiplesView } from '../chart.js'
import { createI18nContext, formatLocalizedNumber, parseLocalizedNumber } from '../i18n/index.js'
import { labelTable } from '../i18n/labels.js'
import { formatMoney, parseMoney } from '../money.js'
import { formatNaturalDate, parseNaturalDate } from '../natural-date.js'
import { formatRepeatRule } from '../repeat-rule.js'
import { de } from '../locales/de.js'
import { en } from '../locales/en.js'
import { pl } from '../locales/pl.js'
import { uk } from '../locales/uk.js'

const packs = [en, uk, pl, de]
const context = (locale: string) => createI18nContext({ locale, locales: packs })

describe('label tables', () => {
  const labels = labelTable<{ clear: string; next: string }>(({ t }) => ({
    clear: t('naturalDate.clear', 'Clear date'),
    next: t('carousel.next', 'Next slide'),
  }))

  it('is English without a language, follows the language, and lets the app replace one text', () => {
    const ukrainian = context('uk')
    expect(labels()).toEqual({ clear: 'Clear date', next: 'Next slide' })
    expect(labels(undefined, ukrainian)).toEqual({ clear: 'Очистити дату', next: 'Наступний слайд' })
    expect(labels({ next: 'Далі' }, ukrainian)).toEqual({ clear: 'Очистити дату', next: 'Далі' })
    // The replaced text does not stay in the shared table.
    expect(labels(undefined, ukrainian).next).toBe('Наступний слайд')
  })
})

describe('repeat rule in every built-in language', () => {
  it.each([
    ['pl', 'FREQ=DAILY', 'Codziennie'],
    ['pl', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO', 'Co 2 tygodnie: poniedziałek'],
    ['pl', 'FREQ=WEEKLY;INTERVAL=5;BYDAY=MO,FR', 'Co 5 tygodni: poniedziałek i piątek'],
    ['pl', 'FREQ=WEEKLY;INTERVAL=22;BYDAY=MO', 'Co 22 tygodnie: poniedziałek'],
    ['de', 'FREQ=WEEKLY;INTERVAL=5;BYDAY=MO,FR', 'Alle 5 Wochen: Montag und Freitag'],
    ['de', 'FREQ=MONTHLY;BYMONTHDAY=-1', 'Jeden Monat am letzten Tag'],
    ['de', 'FREQ=YEARLY;BYMONTH=9;BYMONTHDAY=1;UNTIL=20301231', 'Jedes Jahr am 1. September, bis 31. Dezember 2030'],
    ['uk', 'FREQ=MONTHLY;BYDAY=2TU;COUNT=3', 'Щомісяця у другий вівторок, 3 рази'],
    // A language without a pack: English words, and no mix of two languages.
    ['fr', 'FREQ=WEEKLY;INTERVAL=5;BYDAY=MO,FR', 'Every 5 weeks on Monday and Friday'],
  ])('%s: %s', (locale, rule, sentence) => {
    expect(formatRepeatRule(rule, undefined, context(locale))).toBe(sentence)
  })
})

describe('charts', () => {
  const plain = (view: unknown) => JSON.stringify(view).replace(/[\u00a0\u202f]/g, ' ')

  it('writes every panel of SmallMultiples in the language of the provider', () => {
    const options = {
      label: 'Набір',
      categories: ['2025', '2026'],
      panels: [
        { label: 'Київ', series: [{ name: 'Студенти', values: [1234.5, null] }] },
        { label: 'Львів', series: [{ name: 'Студенти', values: [2345.5, 10] }] },
      ],
    }
    const draw = (i18n?: ReturnType<typeof context>) => plain(smallMultiplesView({ ...options, i18n }, 'a').panels.map((panel, index) => panel.create(`p${index}`)))
    const text = draw(context('uk'))
    expect(text).toContain('1 234,5')
    expect(text).not.toContain('1,234.5')
    // Every built-in text differs between the packs, so no English one may be left.
    const english = Object.entries(en.messages)
      .filter(([key, value]) => key.startsWith('chart.') && typeof value === 'string' && value !== uk.messages[key as keyof typeof uk.messages])
      .map(([, value]) => `"${value as string}"`)
    expect(english.filter(value => draw().includes(value)).length).toBeGreaterThan(2)
    expect(english.filter(value => text.includes(value))).toEqual([])
  })

  it('writes percentages of a second axis in the language of the provider', () => {
    const view = comboChartView({
      label: 'Замовлення',
      categories: ['a', 'b'],
      series: [{ name: 'Замовлення', type: 'bar', values: [1, 2] }, { name: 'Частка', type: 'line', axis: 'secondary', values: [1000, 1005] }],
      comparison: { series: [{ name: 'Замовлення', values: [1, 2] }, { name: 'Частка', values: [995, 990] }] },
      formatSecondaryValue: value => `${value} балів`,
      i18n: context('uk'),
    }, 'b')
    expect(plain(view)).toContain('0,5')
    expect(plain(view)).not.toMatch(/\d\.\d%/)
  })
})

describe('text that is shown can be read back', () => {
  it.each(['en', 'uk', 'pl', 'de', 'de-CH', 'fr', 'es', 'ar', 'ar-EG', 'fa', 'hi', 'en-XA'])('numbers, money and dates in %s', locale => {
    for (const value of [0, 0.5, 12, 1234.5, -1234567.89]) {
      const text = formatLocalizedNumber(value, locale)
      expect(parseLocalizedNumber(text, locale), text).toBe(value)
    }
    for (const value of ['0.05', '1234.50', '1234567.89']) {
      const text = formatMoney(value, 'EUR', locale)
      expect(parseMoney(text, { currency: 'EUR', locale }), text).toEqual({ kind: 'amount', value, currency: 'EUR' })
    }
    const date = formatNaturalDate('2027-02-01', locale)
    expect(parseNaturalDate(date, { locale })?.iso, date).toBe('2027-02-01')
  })
})

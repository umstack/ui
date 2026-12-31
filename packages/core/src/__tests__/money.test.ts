import { describe, expect, it } from 'vitest'
import {
  compareDecimals, currencyDigits, currencyDisplay, formatMoney, fromMinorUnits, normalizeMoney, parseMoney, stepMoney, toMinorUnits,
} from '../money.js'

const spaces = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')
const read = (text: string, locale: string, currency = 'UAH', currencies?: string[]) => {
  const result = parseMoney(text, { locale, currency, currencies })
  return result.kind === 'amount' ? `${result.value} ${result.currency}` : result.kind
}

describe('exact amounts', () => {
  it('uses ISO 4217 decimal places', () => {
    expect(['UAH', 'usd', 'JPY', 'KWD', 'IQD', 'CLF', 'XYZ'].map(currencyDigits)).toEqual([2, 2, 0, 3, 3, 4, 2])
  })

  it('normalizes without rounding or losing digits', () => {
    expect(normalizeMoney('0012.5', 'UAH')).toBe('12.50')
    expect(normalizeMoney('90071992547409931234.05', 'UAH')).toBe('90071992547409931234.05')
    expect(normalizeMoney('12.500', 'UAH')).toBe('12.50')
    expect(normalizeMoney('-0.00', 'UAH')).toBe('0.00')
    expect(normalizeMoney('12.505', 'UAH')).toBeUndefined()
    expect(normalizeMoney('12.5', 'JPY')).toBeUndefined()
    for (const text of ['', '1e5', '1,5', 'NaN', '.', '9'.repeat(41)]) expect(normalizeMoney(text, 'UAH')).toBeUndefined()
  })

  it('converts to and from minor units', () => {
    expect([toMinorUnits('1234.5', 'UAH'), toMinorUnits('-0.05', 'USD'), toMinorUnits('7', 'JPY'), toMinorUnits('1.005', 'USD')])
      .toEqual([123450n, -5n, 7n, undefined])
    expect([fromMinorUnits(123450n, 'UAH'), fromMinorUnits(-5, 'USD'), fromMinorUnits(7, 'JPY'), fromMinorUnits(7, 'KWD')])
      .toEqual(['1234.50', '-0.05', '7', '0.007'])
  })

  it('compares and steps beyond the range of safe numbers', () => {
    expect([compareDecimals('0.1', '0.10'), compareDecimals('-1', '0.5'), compareDecimals('9007199254740993', '9007199254740992'), compareDecimals('a', '1')])
      .toEqual([0, -1, 1, undefined])
    expect(stepMoney('9007199254740992.10', 1, 'UAH', { step: '0.20' })).toBe('9007199254740992.30')
    expect([stepMoney('', 1, 'UAH', { min: '5' }), stepMoney('', -1, 'JPY'), stepMoney('9.50', 1, 'UAH', { max: '10' })])
      .toEqual(['6.00', '-1', '10.00'])
    // The limits are the last amounts that a step may reach.
    expect([stepMoney('5.50', -1, 'UAH', { min: '5' }), stepMoney('6', -1, 'UAH', { min: '5' }), stepMoney('7', -1, 'UAH', { min: '5', max: '10' })])
      .toEqual(['5.00', '5.00', '6.00'])
    expect([stepMoney('1', 1, 'UAH', { step: '0' }), stepMoney('1', 1, 'JPY', { step: '0.5' })]).toEqual(['2.00', '2'])
  })
})

describe('formatMoney', () => {
  it('follows the language and the currency', () => {
    expect(spaces(formatMoney('1234.5', 'UAH', 'uk-UA'))).toBe('1 234,50 ₴')
    expect(formatMoney('1234.5', 'USD', 'en-US')).toBe('$1,234.50')
    expect(formatMoney('1234', 'JPY', 'en-US', 'number')).toBe('1,234')
    expect(spaces(formatMoney('5', 'UAH', 'uk-UA', 'name'))).toContain('грив')
  })

  it('keeps every digit and shows extra decimal places', () => {
    expect(formatMoney('90071992547409931.05', 'USD', 'en-US', 'number')).toBe('90,071,992,547,409,931.05')
    expect(formatMoney('10.505', 'USD', 'en-US', 'number')).toBe('10.505')
    expect(formatMoney('-0.5', 'USD', 'en-US', 'number')).toBe('-0.50')
  })

  it('accepts an unfinished currency code', () => {
    expect(formatMoney('5', 'US', 'en-US')).toBe('5.00')
    expect(currencyDisplay('US').symbol).toBe('US')
  })

  it('places the symbol where the language writes it', () => {
    expect([currencyDisplay('UAH', 'uk-UA'), currencyDisplay('USD', 'en-US')].map(({ symbol, position }) => [symbol, position]))
      .toEqual([['₴', 'end'], ['$', 'start']])
  })
})

describe('parseMoney', () => {
  it.each([
    ['1 234,50', '1234.50 UAH'], ['1234.5', '1234.50 UAH'], ['1\u00a0234,50\u00a0₴', '1234.50 UAH'], ['1\u202f234,5 грн.', '1234.50 UAH'],
    ['1,234.50', '1234.50 UAH'], ['1.234,50', '1234.50 UAH'], ['1.234.567,8', '1234567.80 UAH'], ['1,234,567', '1234567.00 UAH'],
    ['1\'234.50', '1234.50 UAH'], [',5', '0.50 UAH'], ['12,', '12.00 UAH'], ['UAH 12', '12.00 UAH'], ['5 гривень', '5.00 UAH'], ['12.-', '12.00 UAH'],
    ['−12,5', '-12.50 UAH'], ['12,5-', '-12.50 UAH'], ['(12,50 ₴)', '-12.50 UAH'], ['+5', '5.00 UAH'], ['٣٫٥', '3.50 UAH'], ['１２', '12.00 UAH'],
  ])('reads %s in Ukrainian', (text, expected) => expect(read(text, 'uk-UA')).toBe(expected))

  it('keeps an ambiguous extra digit an error instead of multiplying by a thousand', () => {
    expect([read('1,234', 'uk-UA'), read('1.234', 'uk-UA'), read('1,2345', 'uk-UA'), read('1,234.567', 'uk-UA')])
      .toEqual(['decimals', 'decimals', 'decimals', 'decimals'])
    expect([read('1,234', 'uk-UA', 'JPY'), read('1,5', 'uk-UA', 'JPY')]).toEqual(['decimals', 'decimals'])
    expect(read('1,234', 'uk-UA', 'KWD')).toBe('1.234 KWD')
  })

  it('reads the grouping mark of the language as grouping, and as a decimal point when it cannot group', () => {
    expect([read('1,234', 'en-US', 'USD'), read('1,23', 'en-US', 'USD'), read(',50', 'en-US', 'USD')]).toEqual(['1234.00 USD', '1.23 USD', '0.50 USD'])
    expect([read('1.234', 'de-DE', 'EUR'), read('1.23', 'de-DE', 'EUR')]).toEqual(['1234.00 EUR', '1.23 EUR'])
    // Left behind after a digit is deleted from a formatted amount.
    expect([read('1,34.50', 'en-US', 'USD'), read('1,34', 'en-US', 'JPY'), read('1 34,50', 'uk-UA')]).toEqual(['134.50 USD', '134 JPY', '134.50 UAH'])
  })

  it('accepts uneven groups only with the grouping mark of the language and a whole last group', () => {
    // Left behind after a digit is deleted from "1,234,567" and "1,234,56".
    expect([read('1,24,567', 'en-US', 'USD'), read('1,2,345', 'en-US', 'USD'), read('1,2,34', 'en-US', 'JPY')])
      .toEqual(['124567.00 USD', '12345.00 USD', '1234 JPY'])
    expect([read('1,2,34', 'en-US', 'USD'), read('1.2.345', 'en-US', 'USD'), read('1,2,345', 'uk-UA')]).toEqual(['invalid', 'invalid', 'invalid'])
  })

  it('reads three digits after a grouping mark as thousands, but not when nothing stands before it', () => {
    expect([read('1,234', 'en-US', 'KWD'), read(',505', 'en-US', 'USD')]).toEqual(['1234.000 KWD', 'decimals'])
  })

  it('refuses a second sign and a single parenthesis', () => {
    expect([read('(-5)', 'uk-UA'), read('(5', 'uk-UA'), read('5)', 'uk-UA')]).toEqual(['invalid', 'currency', 'currency'])
  })

  it('refuses more digits than it can keep', () => {
    expect([read('5'.padStart(100), 'uk-UA'), read('5'.padStart(101), 'uk-UA')]).toEqual(['5.00 UAH', 'invalid'])
    expect([read('1'.repeat(38), 'uk-UA'), read('1'.repeat(41), 'uk-UA')]).toEqual([`${'1'.repeat(38)}.00 UAH`, 'invalid'])
  })

  it('knows the plural names of a currency', () => {
    expect([read('5 польських злотих', 'uk-UA', 'PLN'), read('2 польські злоті', 'uk-UA', 'PLN'), read('5 Polish zlotys', 'uk-UA', 'PLN')])
      .toEqual(['5.00 PLN', '2.00 PLN', '5.00 PLN'])
  })

  it('takes an offered currency from the text and refuses another', () => {
    const offered = ['UAH', 'USD', 'CAD', 'EUR']
    expect(['€1,234.50', '$5', 'CA$ 5', 'US$5', '5 usd', '$5 CAD', '5 ₴'].map(text => read(text, 'uk-UA', 'UAH', offered)))
      .toEqual(['1234.50 EUR', '5.00 USD', '5.00 CAD', '5.00 USD', '5.00 USD', '5.00 CAD', '5.00 UAH'])
    expect(read('$5', 'en-US', 'CAD', offered)).toBe('5.00 CAD')
    expect(['€5', '5 zł', '$5 UAH', '5%'].map(text => read(text, 'uk-UA', 'UAH'))).toEqual(['currency', 'currency', 'currency', 'currency'])
    expect(read('Rs.500', 'en-IN', 'INR')).not.toBe('0.50 INR')
  })

  it.each(['-', '₴', 'abc', '--5', '-5-', '10-20', '5 + 5', '25.12.2026', '1e5', '1,234.567,89', '1.2.3', '1'.repeat(101)])(
    'does not guess an amount from %s', text => expect(read(text, 'uk-UA')).toBe('invalid'),
  )

  it('distinguishes empty text', () => expect(read(' \u00a0', 'uk-UA')).toBe('empty'))

  it.each(['uk-UA', 'en-US', 'de-DE', 'de-CH', 'fr-FR', 'en-IN', 'pl-PL', 'sv-SE', 'he-IL', 'ar-EG', 'fa-IR', 'hi-IN-u-nu-deva', 'ja-JP'])(
    'reads back everything it formats in %s', locale => {
      for (const currency of ['UAH', 'USD', 'EUR', 'JPY', 'KWD']) {
        for (const amount of ['0', '7', '-7', '999', '1234', '-1234567', '12345678901234567890']) {
          const value = normalizeMoney(amount, currency)!
          for (const style of ['number', 'symbol', 'narrowSymbol'] as const) {
            expect([style, read(formatMoney(value, currency, locale, style), locale, currency)]).toEqual([style, `${value} ${currency}`])
          }
        }
      }
    },
  )
})

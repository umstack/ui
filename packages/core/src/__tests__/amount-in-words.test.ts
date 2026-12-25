import { describe, expect, it } from 'vitest'
import { amountInWords } from '../amount-in-words.js'

describe('amountInWords — Ukrainian', () => {
  it('handles zero and kopiyky-only amounts with proper feminine gender', () => {
    expect(amountInWords(0, { locale: 'uk', currency: 'UAH' })).toBe('нуль гривень')
    expect(amountInWords('0.00', { locale: 'uk', currency: 'UAH', minorFormat: 'digits' })).toBe('нуль гривень 00 копійок')
    expect(amountInWords('-0.00', { locale: 'uk', currency: 'UAH' })).toBe('нуль гривень')
    expect(amountInWords('0.01', { locale: 'uk', currency: 'UAH' })).toBe('одна копійка')
    expect(amountInWords('0.02', { locale: 'uk', currency: 'UAH' })).toBe('дві копійки')
    expect(amountInWords('0.05', { locale: 'uk', currency: 'UAH' })).toBe('п’ять копійок')
    expect(amountInWords('0.50', { locale: 'uk', currency: 'UAH' })).toBe('п’ятдесят копійок')
    expect(amountInWords('0.50', { locale: 'uk', currency: 'UAH', minorFormat: 'digits' })).toBe('нуль гривень 50 копійок')
    expect(amountInWords('0.21', { locale: 'uk', currency: 'UAH' })).toBe('двадцять одна копійка')
    expect(amountInWords('0.22', { locale: 'uk', currency: 'UAH' })).toBe('двадцять дві копійки')
  })

  it('uses feminine gender for hryvnia and masculine gender for dollars and euro', () => {
    expect(amountInWords('1', { locale: 'uk', currency: 'UAH' })).toBe('одна гривня')
    expect(amountInWords('2', { locale: 'uk', currency: 'UAH' })).toBe('дві гривні')
    expect(amountInWords('5', { locale: 'uk', currency: 'UAH' })).toBe('п’ять гривень')
    expect(amountInWords('11', { locale: 'uk', currency: 'UAH' })).toBe('одинадцять гривень')
    expect(amountInWords('21.01', { locale: 'uk', currency: 'UAH' })).toBe('двадцять одна гривня одна копійка')
    expect(amountInWords('22.02', { locale: 'uk', currency: 'UAH' })).toBe('двадцять дві гривні дві копійки')

    expect(amountInWords('1.01', { locale: 'uk', currency: 'USD' })).toBe('один долар США один цент')
    expect(amountInWords('2.02', { locale: 'uk', currency: 'USD' })).toBe('два долари США два центи')
    expect(amountInWords('5.05', { locale: 'uk', currency: 'USD' })).toBe('п’ять доларів США п’ять центів')

    // Euro is indeclinable and takes masculine numerals in Ukrainian.
    expect(amountInWords('1.01', { locale: 'uk', currency: 'EUR' })).toBe('один євро один євроцент')
    expect(amountInWords('2.02', { locale: 'uk', currency: 'EUR' })).toBe('два євро два євроценти')
    expect(amountInWords('5.15', { locale: 'uk', currency: 'EUR' })).toBe('п’ять євро п’ятнадцять євроцентів')
  })

  it('handles thousands (feminine), millions (masculine), and billions (masculine)', () => {
    expect(amountInWords('1000', { locale: 'uk', currency: 'UAH' })).toBe('одна тисяча гривень')
    expect(amountInWords('2002', { locale: 'uk', currency: 'USD' })).toBe('дві тисячі два долари США')
    expect(amountInWords('2002', { locale: 'uk', currency: 'UAH' })).toBe('дві тисячі дві гривні')
    expect(amountInWords('1234.56', { locale: 'uk', currency: 'UAH', capitalize: true }))
      .toBe('Одна тисяча двісті тридцять чотири гривні п’ятдесят шість копійок')
    expect(amountInWords('1234.56', { locale: 'uk', currency: 'UAH', minorFormat: 'digits' }))
      .toBe('одна тисяча двісті тридцять чотири гривні 56 копійок')
    expect(amountInWords('1000000', { locale: 'uk', currency: 'UAH' })).toBe('один мільйон гривень')
    expect(amountInWords('2001001.02', { locale: 'uk', currency: 'UAH' }))
      .toBe('два мільйони одна тисяча одна гривня дві копійки')
    expect(amountInWords('1000000000', { locale: 'uk', currency: 'UAH' })).toBe('один мільярд гривень')
    expect(amountInWords('2500000000.50', { locale: 'uk', currency: 'USD' }))
      .toBe('два мільярди п’ятсот мільйонів доларів США п’ятдесят центів')
  })

  it('accepts grouped decimal strings, comma decimals, bigint, and negative amounts', () => {
    expect(amountInWords('1 200,5', { locale: 'uk', currency: 'UAH' })).toBe('одна тисяча двісті гривень п’ятдесят копійок')
    expect(amountInWords(1_000_000_000n, { locale: 'uk', currency: 'EUR' })).toBe('один мільярд євро')
    expect(amountInWords('-100.05', { locale: 'uk', currency: 'UAH' })).toBe('мінус сто гривень п’ять копійок')
  })
})

describe('amountInWords — English', () => {
  it('formats zero, kopiyky only, hryvnia, dollars, euro, thousands, millions, and billions', () => {
    expect(amountInWords(0, { locale: 'en', currency: 'UAH' })).toBe('zero hryvnias')
    expect(amountInWords('0.00', { locale: 'en', currency: 'USD', includeZeroMinor: true }))
      .toBe('zero dollars and zero cents')
    expect(amountInWords('0.01', { locale: 'en', currency: 'UAH' })).toBe('one kopiyka')
    expect(amountInWords('0.50', { locale: 'en', currency: 'UAH' })).toBe('fifty kopiyky')
    expect(amountInWords('1.01', { locale: 'en', currency: 'UAH' })).toBe('one hryvnia and one kopiyka')
    expect(amountInWords('1234.56', { locale: 'en', currency: 'USD', capitalize: true }))
      .toBe('One thousand two hundred thirty-four dollars and fifty-six cents')
    expect(amountInWords('1000000', { locale: 'en', currency: 'EUR' })).toBe('one million euros')
    expect(amountInWords('3000000000.01', { locale: 'en', currency: 'USD' }))
      .toBe('three billion dollars and one cent')
  })
})

describe('amountInWords — precision safety', () => {
  it('refuses values that lose precision or are invalid', () => {
    expect(() => amountInWords(Number.NaN)).toThrow(RangeError)
    expect(() => amountInWords(Number.POSITIVE_INFINITY)).toThrow(RangeError)
    expect(() => amountInWords(Number.NEGATIVE_INFINITY)).toThrow(RangeError)
    // Floating-point drift (0.1 + 0.2 = 0.30000000000000004)
    expect(() => amountInWords(0.1 + 0.2)).toThrow(RangeError)
    // More than 2 decimal places would silently round kopiyky/cents
    expect(() => amountInWords('12.345')).toThrow(RangeError)
    expect(() => amountInWords(12.345)).toThrow(RangeError)
    // Unsafe integer or float where IEEE-754 ULP >= 0.01
    expect(() => amountInWords(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError)
    expect(() => amountInWords(35_184_372_088_832.5)).toThrow(RangeError)
    // Exceeds supported scale (quadrillion)
    expect(() => amountInWords('1000000000000000')).toThrow(RangeError)
    expect(() => amountInWords(1_000_000_000_000_000n)).toThrow(RangeError)
    // Malformed strings
    expect(() => amountInWords('')).toThrow(RangeError)
    expect(() => amountInWords('abc')).toThrow(RangeError)
    expect(() => amountInWords('1e5')).toThrow(RangeError)
  })
})

describe('amountInWords — language and currency', () => {
  it('reads the language from a regional tag and refuses one it does not know', () => {
    expect(amountInWords('2', { locale: 'uk-UA' })).toBe('дві гривні')
    expect(amountInWords('2', { locale: 'en-GB' })).toBe('two hryvnias')
    // Falling back to English would put the wrong language into a contract.
    expect(() => amountInWords('2', { locale: 'pl' as never })).toThrow(RangeError)
    expect(() => amountInWords('2', { currency: 'PLN' as never })).toThrow(RangeError)
  })

  it('keeps 11 to 14 in the many form at every scale and skips empty groups', () => {
    expect(amountInWords('11012.13')).toBe('одинадцять тисяч дванадцять гривень тринадцять копійок')
    expect(amountInWords('114000014.14')).toBe('сто чотирнадцять мільйонів чотирнадцять гривень чотирнадцять копійок')
    expect(amountInWords('21000000001')).toBe('двадцять один мільярд одна гривня')
    expect(amountInWords('2000000000000', { currency: 'USD' })).toBe('два трильйони доларів США')
    expect(amountInWords('999999999999999.99').split(' ')).toHaveLength(23)
  })
})

import { describe, expect, it } from 'vitest'
import { formatPhoneNumber, parsePhoneNumber } from '../phone.js'

const read = (text: string, country?: string) => {
  const number = parsePhoneNumber(text, country)
  return number && [number.country, number.value, number.length]
}

describe('phone number parsing and formatting', () => {
  it.each([
    ['+380671234567', undefined, 'UA', '+380671234567'],
    ['+380 (0)67 123-45-67', undefined, 'UA', '+380671234567'],
    ['00380 67 123 45 67', undefined, 'UA', '+380671234567'],
    ['067 123 45 67', 'UA', 'UA', '+380671234567'],
    ['67 123 45 67', 'UA', 'UA', '+380671234567'],
    ['+٣٨٠٦٧١٢٣٤٥٦٧', undefined, 'UA', '+380671234567'],
    ['(201) 555-0123', 'US', 'US', '+12015550123'],
    ['1 201 555 0123', 'US', 'US', '+12015550123'],
    ['06 20 123 4567', 'HU', 'HU', '+36201234567'],
    ['8 029 491 19 11', 'BY', 'BY', '+375294911911'],
    // Italian landlines keep their leading zero.
    ['06 1234 5678', 'IT', 'IT', '+390612345678'],
  ])('reads %s in %s', (text, country, expected, value) => {
    expect(read(text, country)).toEqual([expected, value, 'ok'])
  })

  it.each([
    ['+12015550123', undefined, 'US'],
    ['+14165550123', undefined, 'CA'],
    ['+14165550123', 'US', 'CA'],
    ['+12015550123', 'CA', 'US'],
    ['+18765550123', undefined, 'JM'],
    ['+77010001234', undefined, 'KZ'],
    ['+79161234567', undefined, 'RU'],
    ['+447400123456', undefined, 'GB'],
    ['+447781123456', undefined, 'GG'],
    // The metadata cannot separate these two, so the current country stays.
    ['+61412345678', 'CX', 'CX'],
  ])('finds the country of %s from %s', (text, country, expected) => {
    expect(parsePhoneNumber(text, country)?.country).toBe(expected)
  })

  it('tells a Russian trunk 8 from a number that starts with 8 by its length', () => {
    expect(read('8 800 555 35 35', 'RU')).toEqual(['RU', '+78005553535', 'ok'])
    expect(read('800 555 35 35', 'RU')).toEqual(['RU', '+78005553535', 'ok'])
  })

  it('compares the number of digits with the lengths the country uses', () => {
    expect(parsePhoneNumber('+38067123456')?.length).toBe('short')
    expect(parsePhoneNumber('+3806712345678')?.length).toBe('long')
    // The Netherlands has numbers of 9 and 11 digits, but not 10.
    expect(['+31612345678', '+316123456789', '+3197012345678'].map(text => parsePhoneNumber(text)?.length)).toEqual(['ok', 'short', 'ok'])
  })

  it.each(['', '+', '+38', '+380', '+999123456', 'call me', '0671234567'])('reports no number in %s', text => {
    expect(parsePhoneNumber(text)).toBeUndefined()
  })

  it('formats a number for reading and leaves other text alone', () => {
    expect(formatPhoneNumber('+380671234567')).toBe('+380 67 123 45 67')
    expect(formatPhoneNumber('0671234567', 'UA')).toBe('+380 67 123 45 67')
    expect(formatPhoneNumber('+12015550123')).toBe('+1 201 555 0123')
    expect(formatPhoneNumber('extension 12')).toBe('extension 12')
  })
})

import { describe, expect, it } from 'vitest'
import { createPluralizer, formatPlural, selectPluralForm } from '../plural.js'

const ukFiles = { one: 'файл', few: 'файли', many: 'файлів', other: 'файла' }

describe('plural', () => {
  it('formats Ukrainian cardinal plural forms across 0, 1, 2-4, 5-20, 21, 22, 25, 111, 112', () => {
    const cases: [number, string][] = [
      [0, '0 файлів'],
      [1, '1 файл'],
      [2, '2 файли'],
      [3, '3 файли'],
      [4, '4 файли'],
      [5, '5 файлів'],
      [11, '11 файлів'],
      [12, '12 файлів'],
      [14, '14 файлів'],
      [20, '20 файлів'],
      [21, '21 файл'],
      [22, '22 файли'],
      [25, '25 файлів'],
      [101, '101 файл'],
      [102, '102 файли'],
      [111, '111 файлів'],
      [112, '112 файлів'],
      [114, '114 файлів'],
    ]
    for (const [count, expected] of cases) {
      expect(formatPlural(count, ukFiles, { locale: 'uk', formatNumber: false })).toBe(expected)
    }
  })

  it('uses explicit zero form when provided and falls back to CLDR category otherwise', () => {
    expect(
      formatPlural(0, { ...ukFiles, zero: 'Немає файлів' }, { locale: 'uk' }),
    ).toBe('Немає файлів')
    expect(
      formatPlural(0, { zero: 'Немає ({count})', one: '{count} файл', few: '{count} файли', many: '{count} файлів', other: '{count} файла' }, { locale: 'uk' }),
    ).toBe('Немає (0)')
  })

  it('handles fractional and negative counts via Intl.PluralRules', () => {
    expect(selectPluralForm(1.5, ukFiles, 'uk')).toBe('файла')
    expect(selectPluralForm(-1, ukFiles, 'uk')).toBe('файл')
    expect(selectPluralForm(-2, ukFiles, 'uk')).toBe('файли')
    expect(selectPluralForm(-5, ukFiles, 'uk')).toBe('файлів')
  })

  it('supports English, Polish, German, and ordinal forms', () => {
    const en = createPluralizer('en', { formatNumber: false })
    expect(en(0, { one: 'file', other: 'files' })).toBe('0 files')
    expect(en(1, { one: 'file', other: 'files' })).toBe('1 file')
    expect(en(2, { one: 'file', other: 'files' })).toBe('2 files')

    const pl = createPluralizer('pl', { formatNumber: false })
    const plFiles = { one: 'plik', few: 'pliki', many: 'plików', other: 'pliku' }
    expect(pl(1, plFiles)).toBe('1 plik')
    expect(pl(2, plFiles)).toBe('2 pliki')
    expect(pl(5, plFiles)).toBe('5 plików')
    expect(pl(22, plFiles)).toBe('22 pliki')

    const de = createPluralizer('de', { formatNumber: false })
    expect(de(1, { one: 'Datei', other: 'Dateien' })).toBe('1 Datei')
    expect(de(2, { one: 'Datei', other: 'Dateien' })).toBe('2 Dateien')

    const enOrdinal = { one: '{count}st', two: '{count}nd', few: '{count}rd', other: '{count}th' }
    expect(formatPlural(1, enOrdinal, { locale: 'en', type: 'ordinal' })).toBe('1st')
    expect(formatPlural(2, enOrdinal, { locale: 'en', type: 'ordinal' })).toBe('2nd')
    expect(formatPlural(3, enOrdinal, { locale: 'en', type: 'ordinal' })).toBe('3rd')
    expect(formatPlural(4, enOrdinal, { locale: 'en', type: 'ordinal' })).toBe('4th')
    expect(formatPlural(11, enOrdinal, { locale: 'en', type: 'ordinal' })).toBe('11th')
    expect(formatPlural(21, enOrdinal, { locale: 'en', type: 'ordinal' })).toBe('21st')
  })

  it('formats large numbers using locale-aware Intl.NumberFormat when enabled', () => {
    expect(formatPlural(1234, { one: 'file', other: 'files' }, { locale: 'en-US' })).toBe('1,234 files')
  })
})

describe('plural form of the number that is shown', () => {
  it('chooses the form after rounding and for forced decimals', () => {
    expect(formatPlural(1.4, ukFiles, { locale: 'uk', numberFormatOptions: { maximumFractionDigits: 0 } })).toBe('1 файл')
    expect(formatPlural(4.6, ukFiles, { locale: 'uk', numberFormatOptions: { maximumFractionDigits: 0 } })).toBe('5 файлів')
    expect(formatPlural(1, ukFiles, { locale: 'uk', numberFormatOptions: { minimumFractionDigits: 1 } })).toBe('1,0 файла')
    expect(formatPlural(1, { one: 'file', other: 'files' }, { locale: 'en', numberFormatOptions: { minimumFractionDigits: 1 } })).toBe('1.0 files')
  })

  it('counts every decimal place when the number is not formatted', () => {
    expect(formatPlural(1.0001, ukFiles, { locale: 'uk', formatNumber: false })).toBe('1.0001 файла')
  })
})

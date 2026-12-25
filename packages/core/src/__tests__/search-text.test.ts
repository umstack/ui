import { describe, expect, it } from 'vitest'
import { foldSearchText, normalizeApostrophes } from '../search-text.js'

describe('normalizeApostrophes', () => {
  it('maps straight, curly, modifier-letter, and prime apostrophes to one character', () => {
    const variants = [
      "Кам'янець",
      'Кам’янець',
      'Кам‘янець',
      'Камʼянець',
      'Камʹянець',
      'Кам`янець',
      'Кам´янець',
      'Кам＇янець',
      'Кам′янець',
    ]
    for (const variant of variants) {
      expect(normalizeApostrophes(variant)).toBe("Кам'янець")
      expect(normalizeApostrophes(variant, '’')).toBe('Кам’янець')
      expect(normalizeApostrophes(variant, '')).toBe('Камянець')
    }
  })

  it('leaves empty strings and text without apostrophes unchanged', () => {
    expect(normalizeApostrophes('')).toBe('')
    expect(normalizeApostrophes('Київ')).toBe('Київ')
  })
})

describe('foldSearchText', () => {
  it('treats all apostrophe variants and omitted apostrophes identically in search', () => {
    const expected = foldSearchText("Кам'янець-Подільський", 'uk')
    expect(foldSearchText('Кам’янець-Подільський', 'uk')).toBe(expected)
    expect(foldSearchText('Камʼянець-Подільський', 'uk')).toBe(expected)
    expect(foldSearchText('Камянець-Подільський', 'uk')).toBe(expected)
    expect(foldSearchText('П’ятниця', 'uk')).toBe(foldSearchText("п'ятниця", 'uk'))
    expect(foldSearchText('Пʼятниця', 'uk')).toBe(foldSearchText('пятниця', 'uk'))
  })

  it('keeps Ukrainian й and ї distinct from и and і while folding accents and ґ', () => {
    expect(foldSearchText('Київ', 'uk')).toBe('київ')
    expect(foldSearchText('Киі\u0308в', 'uk')).toBe('київ')
    expect(foldSearchText('Киів', 'uk')).not.toBe(foldSearchText('Київ', 'uk'))
    expect(foldSearchText('Край', 'uk')).not.toBe(foldSearchText('Краи', 'uk'))
    expect(foldSearchText('Ґалаґан', 'uk')).toBe('галаган')
    expect(foldSearchText('Café')).toBe('cafe')
  })
})

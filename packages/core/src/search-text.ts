/** Letters that Unicode decomposes into a base plus a mark, but that are separate letters in Ukrainian. */
const marksOutsideLetters = /(и\u0306|і\u0308)|(?![\0-\x7f])\p{Diacritic}/gu
const apostrophes = /['’‘ʼʹ`´＇′]/g
const ascii = /^[\0-\x7f]*$/

export type KeyboardLayoutDirection = 'en-to-uk' | 'uk-to-en' | 'auto'

export interface SearchMatchOptions {
  /** Locale for case folding. */
  locale?: string
  /** Match queries typed on the wrong English/Ukrainian keyboard layout when direct search misses. Defaults to `true`. */
  keyboardLayout?: boolean
}

/** Standard QWERTY English <-> Ukrainian keyboard layout pairs (lowercase + uppercase). */
const enKeys = "qwertyuiop[]\\asdfghjkl;'zxcvbnm,.QWERTYUIOP{}|ASDFGHJKL:\"ZXCVBNM<>"
const ukKeys = 'йцукенгшщзхїґфівапролджєячсмитьбюЙЦУКЕНГШЩЗХЇҐФІВАПРОЛДЖЄЯЧСМИТЬБЮ'

const enToUkMap = new Map<string, string>()
const ukToEnMap = new Map<string, string>()
for (let index = 0; index < enKeys.length; index++) {
  const en = enKeys[index]!
  const uk = ukKeys[index]!
  enToUkMap.set(en, uk)
  ukToEnMap.set(uk, en)
}

const latinPattern = /[a-zA-Z]/
const cyrillicPattern = /[а-яєіїґА-ЯЄІЇҐ]/

function detectDirection(value: string): 'en-to-uk' | 'uk-to-en' {
  let latin = 0
  let cyrillic = 0
  for (const ch of value) {
    if (cyrillicPattern.test(ch)) cyrillic++
    else if (latinPattern.test(ch)) latin++
  }
  return cyrillic > latin ? 'uk-to-en' : 'en-to-uk'
}

/**
 * Converts text typed on the wrong English (QWERTY) or Ukrainian keyboard layout to the other layout.
 * For example, `"ghbdsn"` becomes `"привіт"` and `"руддщ"` becomes `"hello"`.
 */
export function convertKeyboardLayout(value: string, direction: KeyboardLayoutDirection = 'auto'): string {
  if (!value) return ''
  const resolved = direction === 'auto' ? detectDirection(value) : direction
  const table = resolved === 'en-to-uk' ? enToUkMap : ukToEnMap
  let result = ''
  for (const ch of value) {
    result += table.get(ch) ?? ch
  }
  return result
}

/**
 * Replaces apostrophe variants (`'`, `’`, `‘`, `ʼ`, `ʹ`, `` ` ``, `´`, `＇`, `′`) with a single character.
 * Use an empty string when folding text for search, or a canonical apostrophe when normalizing display text.
 */
export function normalizeApostrophes(value: string, replacement = "'"): string {
  return value.replace(apostrophes, replacement)
}

/**
 * Text form used to compare a query with a label. Ignores case, accents, stress marks and apostrophes,
 * and lets "г" find "ґ". Keeps "й" and "ї" apart from "и" and "і", in composed or decomposed input.
 * Vowel signs of other scripts stay, and so do decomposed Hangul syllables, which match while being typed.
 */
export function foldSearchText(value: string, locale?: string): string {
  const text = normalizeApostrophes(value.toLocaleLowerCase(locale), '')
  if (ascii.test(text)) return text
  return text.normalize('NFD')
    .replace(marksOutsideLetters, (_match, letter?: string) => letter?.normalize('NFC') ?? '')
    .replaceAll('ґ', 'г')
}

/**
 * Folded version of `query` converted to the opposite English/Ukrainian keyboard layout.
 * Returns `undefined` when conversion produces no change from the raw folded query.
 */
export function alternateSearchText(query: string, locale?: string): string | undefined {
  if (!query) return undefined
  const converted = convertKeyboardLayout(query, 'auto')
  if (converted === query) return undefined
  const folded = foldSearchText(converted, locale)
  if (!folded || folded === foldSearchText(query, locale)) return undefined
  return folded
}

/**
 * Checks whether `text` matches `query` using case, accent, apostrophe, and optional EN<->UK
 * keyboard-layout folding. Direct matches are checked first so normal text behavior stays unchanged.
 */
export function searchMatches(text: string, query: string, options: SearchMatchOptions = {}): boolean {
  const { locale, keyboardLayout = true } = options
  const foldedQuery = foldSearchText(query, locale)
  if (!foldedQuery) return true
  const foldedText = foldSearchText(text, locale)
  if (foldedText.includes(foldedQuery)) return true
  if (!keyboardLayout) return false
  const alternate = alternateSearchText(query, locale)
  return alternate !== undefined && foldedText.includes(alternate)
}

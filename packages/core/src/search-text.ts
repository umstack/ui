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
  const [from, to] = resolved === 'en-to-uk' ? [enKeys, ukKeys] : [ukKeys, enKeys]
  let result = ''
  for (const ch of value) {
    const key = from.indexOf(ch)
    result += key < 0 ? ch : to[key]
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

/** Shorter conversions match by chance: "in" is "шт", and a dot is "ю". */
const minConvertedKeys = 3
const anyLetter = /\p{L}/u

/**
 * Folded version of `query` converted to the opposite English/Ukrainian keyboard layout.
 * Returns `undefined` for a query without letters or with fewer than three keys that differ between the
 * layouts, so numbers, punctuation and one or two typed letters never match other text by chance.
 */
export function alternateSearchText(query: string, locale?: string): string | undefined {
  if (!anyLetter.test(query)) return undefined
  const typed = [...query]
  const converted = [...convertKeyboardLayout(query)]
  if (converted.filter((key, index) => key !== typed[index]).length < minConvertedKeys) return undefined
  return foldSearchText(converted.join(''), locale) || undefined
}

/**
 * The words of `query`, each as typed and as typed on the other keyboard layout, for searches that match
 * word by word. Returns `undefined` when `alternateSearchText` does.
 */
export function alternateSearchWords(query: string, locale?: string): string[][] | undefined {
  if (alternateSearchText(query, locale) === undefined) return undefined
  return query.trim().split(/\s+/)
    .map(word => [...new Set([foldSearchText(word, locale), foldSearchText(convertKeyboardLayout(word), locale)])].filter(Boolean))
    .filter(words => words.length > 0)
}

/**
 * Checks whether `text` matches `query` using case, accent, apostrophe, and optional EN<->UK
 * keyboard-layout folding. When you filter a list, use the other layout only if no item matches directly:
 * see `alternateSearchText`.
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

/** Where the text matches a query by the rules of `foldSearchText`, as start and end positions in the text itself. */
export function findSearchText(text: string, query: string): [start: number, end: number][] {
  const needle = foldSearchText(query)
  if (!needle) return []
  let folded = ''
  /** For each folded character, the position of its letter in the text. */
  const starts: number[] = []
  const ends: number[] = []
  if (ascii.test(text) && text.search(apostrophes) === -1) {
    folded = text.toLocaleLowerCase()
  } else {
    // A letter and its marks fold together, so the length of the text can change.
    for (const { 0: letter, index } of text.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
      const part = foldSearchText(letter)
      folded += part
      for (let i = 0; i < part.length; i++) {
        starts.push(index)
        ends.push(index + letter.length)
      }
    }
  }
  const result: [number, number][] = []
  for (let at = folded.indexOf(needle); at !== -1; at = folded.indexOf(needle, at + needle.length)) {
    const last = at + needle.length - 1
    result.push([starts[at] ?? at, ends[last] ?? last + 1])
  }
  return result
}

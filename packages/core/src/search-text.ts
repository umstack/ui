/** Letters that Unicode decomposes into a base plus a mark, but that are separate letters in Ukrainian. */
const marksOutsideLetters = /(и\u0306|і\u0308)|(?![\0-\x7f])\p{Diacritic}/gu
const apostrophes = /['’‘ʼʹ`´＇′]/g
const ascii = /^[\0-\x7f]*$/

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

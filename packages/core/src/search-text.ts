/** Letters that Unicode decomposes into a base plus a mark, but that are separate letters in Ukrainian. */
const marksOutsideLetters = /(и\u0306|і\u0308)|\p{M}/gu
const apostrophes = /['’‘ʼʹ`´＇]/g

/**
 * Text form used to compare a query with a label. Ignores case, accents, stress marks and apostrophes,
 * and lets "г" find "ґ". Keeps "й" and "ї" apart from "и" and "і", in composed or decomposed input.
 */
export function foldSearchText(value: string, locale?: string): string {
  return value.toLocaleLowerCase(locale).normalize('NFD')
    .replace(marksOutsideLetters, (_match, letter?: string) => letter ?? '')
    .normalize('NFC')
    .replace(apostrophes, '')
    .replaceAll('ґ', 'г')
}
